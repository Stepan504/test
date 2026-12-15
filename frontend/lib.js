import { h, fragment } from "./dom.js";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "./dom.js";
import {
  ChevronDown,
  X,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  Building2,
  LockKeyhole,
  TreePalm,
  Cross,
} from "./icons.js";
export const ctx = createContext({});
export function useApp() {
  return useContext(ctx);
}
export const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export const dayNames = [
  "понедельник",
  "вторник",
  "среда",
  "четверг",
  "пятница",
  "суббота",
  "воскресенье",
];
export const monthNames = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];
export const months = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];
export const kinds = {
  WORK: "Рабочая смена",
  DAY_OFF: "Выходной",
  VACATION: "Отпуск",
  SICK_LEAVE: "Больничный",
  NOT_SCHEDULED: "Без смены",
  UNKNOWN: "Нет данных",
};
export const available = {
  AVAILABLE: "Доступен",
  DAY_OFF: "Выходной",
  VACATION: "Отпуск",
  SICK_LEAVE: "Больничный",
  UNKNOWN: "Нет данных",
};
export const pad = (n) => String(n).padStart(2, "0");
export const dateOf = (d) => new Date(d + "T12:00:00");
export const iso = (d) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export function add(d, n) {
  let v = dateOf(d);
  v.setDate(v.getDate() + n);
  return iso(v);
}
export const dow = (d) => (dateOf(d).getDay() + 6) % 7;
export const week = (d) =>
  Array.from({ length: 7 }, (_, i) => add(d, i - dow(d)));
export function period(d, m) {
  if (m === "day") return [d];
  if (m === "week") return week(d);
  let v = dateOf(d);
  v.setMonth(v.getMonth() + 1, 0);
  return Array.from(
    { length: v.getDate() },
    (_, i) => d.slice(0, 8) + pad(i + 1),
  );
}
export function pretty(d, year = true) {
  let v = dateOf(d);
  return (
    v.getDate() +
    " " +
    monthNames[v.getMonth()] +
    (year ? " " + v.getFullYear() : "")
  );
}
export function title(ds, m) {
  const a = dateOf(ds[0]),
    b = dateOf(ds.at(-1));
  if (m === "month") return months[a.getMonth()] + " " + a.getFullYear();
  if (m === "day") return pretty(ds[0]);
  return (
    (a.getMonth() === b.getMonth()
      ? a.getDate()
      : pretty(ds[0], a.getFullYear() !== b.getFullYear())) +
    " – " +
    pretty(ds.at(-1))
  );
}
export const fmt = (n) =>
  n?.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) ?? "—";
export const mins = (s) =>
  s ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3)) : 0;
export const time = (n) => pad(Math.floor(n / 60)) + ":" + pad(n % 60);
export const hours = (s) =>
  s?.shift_start
    ? (mins(s.shift_end) -
        mins(s.shift_start) -
        mins(s.break_end) +
        mins(s.break_start)) /
      60
    : 0;
export const fullname = (e) => e.full_name.split(" ").slice(0, 2).join(" ");
export const byName = (a, b) => a.full_name.localeCompare(b.full_name, "ru");
export const pairs = (rows) => Object.fromEntries(rows.map((x) => [x.id, x]));
export const sortDays = (rows) =>
  Object.fromEntries(rows.map((x) => [x.employee_id + "/" + x.date, x]));
export const toggle = (a, i) =>
  a.includes(i) ? a.filter((x) => x !== i) : [...a, i];
export const percent = (n) => (n == null ? "—" : fmt(n) + "%");
export async function api(url, method = "GET", body) {
  let data = body instanceof FormData;
  let res = await fetch("/api/" + url, {
    method,
    headers: body && !data ? { "Content-Type": "application/json" } : {},
    body: data ? body : JSON.stringify(body),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => ({}))).detail ||
        "Сервер недоступен. Повторите попытку.",
    );
  return url.startsWith("export/") ? res.blob() : res.json();
}
export function Avatar({ e }) {
  return h(
    "span",
    { className: "avatar a" + ((e.id - 1) % 8) },
    e.full_name
      .split(" ")
      .slice(0, 2)
      .map((p) => p[0])
      .join(""),
  );
}
export function Person({ e, sub = true }) {
  let { open, deps } = useApp();
  return h(
    "button",
    {
      className: "person",
      onClick: () => open("person", { e }),
      title: e.full_name,
    },
    h(Avatar, { e }),
    h(
      "span",
      null,
      h("b", null, fullname(e)),
      sub && h("small", null, deps[e.department_id].name),
    ),
  );
}
export function Select({
  value,
  onChange,
  list,
  empty,
  icon: Icon,
  label,
  disabled = false,
}) {
  let items = Array.isArray(list)
    ? list.map((x) => [x.id, x.name || x.full_name])
    : Object.entries(list);
  const opts = empty ? [[0, empty], ...items] : items;
  return h(
    "span",
    { className: "select" },
    Icon && h(Icon, { size: 16 }),
    h(
      "span",
      null,
      opts.find(([k]) => String(k) === String(value))?.[1] ?? "Выбрать",
    ),
    h(
      "select",
      {
        disabled,
        "aria-label": label || empty,
        value: value ?? "",
        onChange: (e) =>
          onChange(
            Array.isArray(list) ? Number(e.target.value) : e.target.value,
          ),
      },
      opts.map(([k, v]) => h("option", { key: k, value: k }, v)),
    ),
    h(ChevronDown, { size: 15 }),
  );
}
export function SearchBox({ value, set }) {
  return h(
    "label",
    { className: "search" },
    h(Search, { size: 17 }),
    h("input", {
      "aria-label": "Поиск сотрудника",
      value,
      onChange: (e) => set(e.target.value),
      placeholder: "Поиск сотрудника",
    }),
    value &&
      h(
        "button",
        { "aria-label": "Очистить", onClick: () => set("") },
        h(X, { size: 15 }),
      ),
  );
}
export function DepartmentFilter({ all = true }) {
  const { dep, setDep, data } = useApp();
  return h(Select, {
    icon: Building2,
    list: data.department,
    value: dep,
    onChange: setDep,
    label: "Отдел",
    empty: all ? "Все отделы" : null,
  });
}
export function Period({ single = false }) {
  let { date, setDate, mode, setMode, ds, data } = useApp();
  function move(n) {
    if (mode === "month") {
      let d = dateOf(date);
      d.setMonth(d.getMonth() + n, 1);
      setDate(iso(d));
    } else setDate(add(date, n * (mode === "day" ? 1 : 7)));
  }
  return h(
    "div",
    { className: "period flex items-center justify-between gap-3 flex-wrap" },
    h(
      "div",
      { className: "flex items-center gap-3 flex-wrap" },
      h(
        "div",
        { className: "arrows" },
        h(
          "button",
          { "aria-label": "Назад", onClick: () => move(-1) },
          h(ChevronLeft, null),
        ),
        h(
          "button",
          { "aria-label": "Вперёд", onClick: () => move(1) },
          h(ChevronRight, null),
        ),
      ),
      h(
        "label",
        { className: "datePicker" },
        h(CalendarDays, { size: 18 }),
        title(ds, mode),
        h(ChevronDown, { size: 16 }),
        h("input", {
          type: "date",
          "aria-label": "Перейти к дате",
          value: date,
          onClick: (e) => e.currentTarget.showPicker?.(),
          onChange: (e) => e.target.value && setDate(e.target.value),
        }),
      ),
      h(
        "button",
        { className: "btn today", onClick: () => setDate(data.today) },
        "Сегодня",
      ),
    ),
    !single &&
      h(
        "div",
        { className: "switch" },
        Object.entries({ day: "День", week: "Неделя", month: "Месяц" }).map(
          ([m, v]) =>
            h(
              "button",
              {
                key: m,
                className: m === mode ? "picked" : "",
                onClick: () => setMode(m),
              },
              v,
            ),
        ),
      ),
  );
}
export function Block({ s, small = false }) {
  let kind = s?.status || "UNKNOWN";
  return h(
    "span",
    { className: "block " + kind + (small ? " small" : "") },
    kind === "WORK"
      ? h(
          fragment,
          null,
          h("strong", null, s.shift_start, "–", s.shift_end),
          h(
            "span",
            null,
            s?.is_fixed ? h(LockKeyhole, { size: 11 }) : null,
            fmt(hours(s)),
            " ч",
          ),
        )
      : h(
          fragment,
          null,
          kind === "VACATION"
            ? h(TreePalm, { size: 15 })
            : kind === "SICK_LEAVE"
              ? h(Cross, { size: 14 })
              : null,
          kind === "UNKNOWN" ? "—" : kinds[kind],
        ),
  );
}
export function Modal({ title: title2, children, wide = false }) {
  let { close, busy } = useApp();
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return h(
    "dialog",
    {
      ref,
      className: wide ? "wide" : "",
      onCancel: (e) => {
        e.preventDefault();
        if (!busy) close();
      },
      onClick: (e) => {
        if (e.target === ref.current && !busy) close();
      },
    },
    h(
      "div",
      { className: "modalBox" },
      h(
        "div",
        { className: "modalHead" },
        h("h2", null, title2),
        h(
          "button",
          {
            className: "mini",
            onClick: close,
            disabled: busy,
            "aria-label": "Закрыть",
          },
          h(X, { size: 20 }),
        ),
      ),
      children,
    ),
  );
}
export function Footer({
  submit = "Сохранить",
  disabled = false,
  extra = null,
}) {
  const { close, busy, err } = useApp();
  return h(
    fragment,
    null,
    err && h("div", { role: "alert", className: "error" }, err),
    h(
      "div",
      { className: "modalFoot" },
      extra,
      h("div", { className: "grow" }),
      h(
        "button",
        { className: "btn", type: "button", onClick: close, disabled: busy },
        "Отмена",
      ),
      h(
        "button",
        {
          type: "submit",
          className: "btn primary",
          disabled: disabled || busy,
        },
        busy ? "Обработка…" : submit,
      ),
    ),
  );
}
export function Field({ label, children }) {
  return h("label", { className: "field" }, h("span", null, label), children);
}
export function Dates({ v, put }) {
  return h(
    "div",
    { className: "two" },
    h(
      Field,
      { label: "С даты" },
      h("input", {
        type: "date",
        required: true,
        value: v.date_from,
        onChange: (e) => put({ date_from: e.target.value }),
      }),
    ),
    h(
      Field,
      { label: "По дату" },
      h("input", {
        type: "date",
        required: true,
        min: v.date_from,
        value: v.date_to,
        onChange: (e) => put({ date_to: e.target.value }),
      }),
    ),
  );
}
export function Tick({ value, set, children }) {
  return h(
    "label",
    { className: "tick" },
    h("input", {
      type: "checkbox",
      checked: !!value,
      onChange: (e) => set(e.target.checked),
    }),
    children,
  );
}
export function useFields(initial) {
  let [v, set] = useState(initial);
  return [v, (p) => set((x) => ({ ...x, ...p }))];
}
