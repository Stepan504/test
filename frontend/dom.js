// Browser rendering for the single-page workspace. Components describe their
// children first. Updating the same DOM nodes preserves focus and scroll position.
export const fragment = Symbol("fragment");
export const h = (tag, props, ...children) => ({
  tag,
  props: props || {},
  children,
});
export const createContext = (current) => ({ current });
export const useContext = (ctx) => ctx.current;

let component, cursor, pending, render;
const instances = new Map();
function slot() {
  return (component.slots[cursor++] ??= {});
}
export function useState(initial) {
  const cell = slot();
  if (!("value" in cell)) cell.value = initial;
  return [
    cell.value,
    (value) => {
      const next = typeof value === "function" ? value(cell.value) : value;
      if (Object.is(next, cell.value)) return;
      cell.value = next;
      if (!pending) {
        pending = true;
        queueMicrotask(render);
      }
    },
  ];
}
export function useRef(initial) {
  return useState({ current: initial })[0];
}
function changed(cell, deps) {
  const old = cell.deps;
  cell.deps = deps;
  return (
    !old ||
    !deps ||
    old.length !== deps.length ||
    deps.some((v, i) => !Object.is(v, old[i]))
  );
}
export function useMemo(get, deps) {
  const cell = slot();
  if (changed(cell, deps)) cell.value = get();
  return cell.value;
}
let effects;
export function useEffect(run, deps) {
  const cell = slot();
  if (changed(cell, deps))
    effects.push(() => {
      cell.dispose?.();
      cell.dispose = run();
    });
}

function expand(v, path, out) {
  if (v == null || typeof v === "boolean") return;
  if (Array.isArray(v)) {
    v.forEach((child, i) =>
      expand(child, path + "/" + (child?.props?.key ?? i), out),
    );
  } else if (typeof v !== "object") out.push(String(v));
  else if (v.tag === fragment) expand(v.children, path, out);
  else if (typeof v.tag === "function") {
    const key = path + ":" + v.tag.name;
    component = instances.get(key) || { slots: [] };
    cursor = 0;
    const result = v.tag({ ...v.props, children: v.children });
    if (cursor) {
      component.active = true;
      instances.set(key, component);
    }
    expand(result, key, out);
  } else {
    v.path = path;
    out.push(v);
  }
}

function prop(el, name, value) {
  if (name === "key") return;
  if (name === "ref") {
    if (value) value.current = el;
    return;
  }
  if (name === "style") {
    el.removeAttribute("style");
    for (const [k, n] of Object.entries(value || {}))
      el.style[k] = typeof n === "number" ? n + "px" : n;
    return;
  }
  if (name.startsWith("on")) {
    let event = name.toLowerCase();
    if (
      event === "onchange" &&
      (el.localName === "textarea" ||
        (el.localName === "input" &&
          !["file", "checkbox", "radio", "date", "time"].includes(el.type)))
    )
      event = "oninput";
    el[event] = value || null;
    return;
  }
  if (name === "className") name = "class";
  if (name === "checked") {
    el.checked = !!value;
    return;
  }
  if (name === "value") {
    if (el.value !== String(value ?? "")) el.value = value ?? "";
    return;
  }
  if (value == null || value === false) el.removeAttribute(name);
  else el.setAttribute(name, value === true ? "" : String(value));
}

function reconcile(parent, children, path) {
  const list = [];
  expand(children, path, list);
  let el = parent.firstChild;
  for (const v of list) {
    const tag = typeof v === "string" ? "#text" : v.tag;
    if (!el || (el.localName || el.nodeName) !== tag) {
      const svg =
        tag === "svg" || parent.namespaceURI === "http://www.w3.org/2000/svg";
      const fresh =
        tag === "#text"
          ? document.createTextNode(v)
          : svg
            ? document.createElementNS("http://www.w3.org/2000/svg", tag)
            : document.createElement(tag);
      if (el) el.replaceWith(fresh);
      else parent.append(fresh);
      el = fresh;
    }
    if (tag === "#text") {
      if (el.data !== v) el.data = v;
    } else {
      const prev = el._props || {};
      for (const k in prev) if (!(k in v.props)) prop(el, k, null);
      for (const [k, val] of Object.entries(v.props)) {
        if (k !== "value" && (val !== prev[k] || k === "checked"))
          prop(el, k, val);
      }
      if (v.children.length || el.firstChild) reconcile(el, v.children, v.path);
      if ("value" in v.props) prop(el, "value", v.props.value);
      el._props = v.props;
    }
    el = el.nextSibling;
  }
  while (el) {
    const next = el.nextSibling;
    el.remove();
    el = next;
  }
}
export function mount(App) {
  const root = document.getElementById("root");
  render = () => {
    pending = false;
    effects = [];
    for (const item of instances.values()) item.active = false;
    reconcile(root, [h(App)], "root");
    for (const [key, item] of instances) {
      if (!item.active) {
        for (const cell of item.slots) cell.dispose?.();
        instances.delete(key);
      }
    }
    for (const effect of effects) effect();
    const dialog = root.querySelector("dialog");
    if (dialog && !dialog.open) dialog.showModal();
  };
  render();
}
