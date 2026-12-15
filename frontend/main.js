import { h, fragment, mount } from "./dom.js";
import { useEffect, useState, useMemo, useRef } from "./dom.js";
import {
  CalendarDays,
  UsersRound,
  ChartColumn,
  Building2,
  ChartNoAxesCombined,
  Layers,
  Settings2,
  CircleHelp,
  Download,
  Upload,
  Sparkles,
  Menu,
  X,
  Plus,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
} from "./icons.js";
import { api, ctx, iso, period, pairs, sortDays, byName } from "./lib.js";
import Schedule from "./Schedule.js";
import { Directory, RecordModal } from "./Directory.js";
import { Coverage, Workload, IntervalModal, Settings } from "./Analytics.js";
import { ScheduleModal, Transfer, Help } from "./Dialogs.js";
const nav = {
  schedule: [CalendarDays, "График смен"],
  workload: [ChartColumn, "Нагрузка"],
  coverage: [ChartNoAxesCombined, "Покрытие"],
  employees: [UsersRound, "Сотрудники"],
  departments: [Building2, "Отделы"],
  templates: [Layers, "Шаблоны смен"],
  settings: [Settings2, "Настройки"],
};
const label = {
  employees: "Добавить сотрудника",
  departments: "Создать отдел",
  templates: "Создать шаблон",
};
function App() {
  const [page, setPage] = useState("schedule"),
    [date, setDate] = useState(iso(new Date())),
    [view, setMode] = useState("week");
  const [dep, setD] = useState(0),
    [filter, setFilter] = useState(""),
    [status, setStatus] = useState("0"),
    [only, setOnly] = useState(0);
  const [data, setData] = useState(null),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [seq, reload] = useState(0);
  const [popup, show] = useState(null),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [toast, note] = useState("");
  const [mobile, menu] = useState(false),
    [compact, collapse] = useState(false);
  const mode = page === "workload" ? "day" : view;
  const ds = useMemo(() => period(date, mode), [date, mode]);
  const start = ds[0],
    end = ds.at(-1);
  const query = "state?start=" + start + "&end=" + end + "&dep=" + dep;
  const latest = useRef(query);
  latest.current = query;
  useEffect(() => {
    let alive = true;
    api(query)
      .then((r) => {
        if (!alive) return;
        if (!data && r.work_schedule.length) {
          let list = r.work_schedule.map((x) => x.date).sort();
          if (r.today < list[0] || r.today > list.at(-1))
            setDate(list[Math.floor(list.length / 2)]);
        }
        setData(r);
        setLoaded(query);
        setError("");
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [query, seq]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => note(""), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const lookup = useMemo(
    () =>
      data
        ? {
            deps: pairs(data.department),
            emps: pairs(data.employee),
            templates: pairs(data.shift_template),
            people: [...data.employee].sort(byName),
            sh: sortDays(data.work_schedule),
            av: sortDays(data.employee_availability),
            rules: Object.fromEntries(
              data.planning_rules.map((r) => [r.department_id, r]),
            ),
          }
        : {},
    [data],
  );
  const reset = () => {
    setFilter("");
    setStatus("0");
    setOnly(0);
  };
  const setDep = (d) => {
    setD(d);
    setOnly(0);
  };
  const close = () => {
    show(null);
    setErr("");
  };
  const open = (kind, p = {}) => {
    menu(false);
    setErr("");
    show({ kind, ...p });
  };
  function go(p, d = dep, person = 0) {
    close();
    menu(false);
    reset();
    setOnly(person);
    if (["workload", "settings"].includes(p) && !d)
      d =
        data.department.find((x) => x.is_active)?.id ||
        data.department[0]?.id ||
        0;
    setD(d);
    setPage(p);
  }
  async function send(
    url,
    body,
    method = "PUT",
    message = "Изменения сохранены",
    after,
    refresh = true,
  ) {
    setBusy(true);
    setErr("");
    try {
      let res = await api(
        url + (url.includes("?") ? "&" : "?") + "rev=" + data.revision,
        method,
        body,
      );
      if (refresh) {
        const current = latest.current;
        const updated = await api(current);
        if (latest.current === current) {
          setData(updated);
          setLoaded(current);
        } else reload((x) => x + 1);
      }
      if (after) after(res);
      else close();
      if (message) note(message);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (error)
    return h(
      "div",
      { className: "loading" },
      error,
      h(
        "button",
        {
          className: "btn",
          onClick: () => {
            setError("");
            reload((x) => x + 1);
          },
        },
        "Повторить",
      ),
    );
  if (!data)
    return h(
      "div",
      { className: "loading" },
      h("span", { className: "spinner" }),
      "Загрузка графика…",
    );
  const context = {
    ...lookup,
    page,
    go,
    mode,
    setMode,
    date,
    setDate,
    ds,
    start,
    end,
    data,
    dep,
    setDep,
    filter,
    setFilter,
    status,
    setStatus,
    only,
    setOnly,
    reset,
    popup,
    open,
    close,
    send,
    busy,
    err,
    setErr,
    note,
    loaded: loaded === query,
  };
  function Item({ id }) {
    const [Icon, name] = nav[id];
    return h(
      "button",
      {
        title: name,
        onClick: () => go(id),
        className: "navLink " + (page === id ? "active" : ""),
      },
      h(Icon, { size: 19 }),
      h("span", null, name),
      id === "employees" && h("small", null, data.employee.length),
    );
  }
  ctx.current = context;
  const imports = h(
    "button",
    { className: "btn", onClick: () => open("import") },
    h(Upload, null),
    "Импорт Excel",
  );
  const exports = h(
    "button",
    { className: "btn", onClick: () => open("export") },
    h(Download, null),
    "Экспорт",
  );
  return h(
    fragment,
    null,
    h(
      "div",
      {
        className:
          "app " + (compact ? "compact " : "") + (mobile ? "mobile" : ""),
      },
      mobile && h("div", { className: "shade", onClick: () => menu(false) }),
      h(
        "aside",
        null,
        h(
          "div",
          { className: "brand" },
          h(
            "svg",
            { viewBox: "0 0 36 36", width: "36", height: "36", fill: "none" },
            h("rect", { width: "36", height: "36", rx: "11", fill: "#6a50ef" }),
            h(
              "g",
              { stroke: "white", strokeWidth: "4.3", strokeLinecap: "round" },
              h("path", { d: "M8.8 21.7 12.5 12.8" }),
              h("path", { d: "M14.4 26.4 21.6 9.6" }),
              h("path", { d: "M23.5 23.2 27.2 14.3" }),
            ),
          ),
          h("strong", null, "Смена"),
          h("span", null, "WFM"),
          h(
            "button",
            {
              "aria-label": "Закрыть меню",
              className: "hamburger",
              onClick: () => menu(false),
            },
            h(X, null),
          ),
        ),
        h(
          "nav",
          null,
          h("h4", null, "Планирование"),
          h(Item, { id: "schedule" }),
          h(Item, { id: "workload" }),
          h(Item, { id: "coverage" }),
          h("h4", null, "Справочники"),
          h(Item, { id: "employees" }),
          h(Item, { id: "departments" }),
          h(Item, { id: "templates" }),
        ),
        h(
          "div",
          { className: "sideEnd" },
          h(Item, { id: "settings" }),
          h(
            "button",
            {
              className: "navLink",
              title: "Справка",
              onClick: () => open("help"),
            },
            h(CircleHelp, { size: 19 }),
            h("span", null, "Справка"),
          ),
          h(
            "div",
            { className: "collapseRow" },
            h(
              "button",
              {
                className: "navLink",
                title: compact ? "Развернуть меню" : "Свернуть меню",
                onClick: () => collapse(!compact),
              },
              compact
                ? h(PanelLeftOpen, { size: 19 })
                : h(PanelLeftClose, { size: 19 }),
              h("span", null, "Свернуть меню"),
            ),
          ),
        ),
      ),
      h(
        "main",
        null,
        h(
          "header",
          null,
          h(
            "div",
            { className: "flex items-center gap-3" },
            h(
              "button",
              {
                className: "hamburger",
                "aria-label": "Открыть меню",
                onClick: () => menu(true),
              },
              h(Menu, null),
            ),
            h("h1", null, nav[page][1]),
          ),
          h(
            "div",
            { className: "actions" },
            ["schedule", "employees"].includes(page) && imports,
            ["schedule", "coverage"].includes(page) && exports,
            page === "schedule" &&
              h(
                "button",
                { className: "btn primary", onClick: () => open("plan") },
                h(Sparkles, null),
                "Автопланирование",
              ),
            label[page] &&
              h(
                "button",
                { className: "btn primary", onClick: () => open(page) },
                h(Plus, null),
                label[page],
              ),
            page === "workload" &&
              h(
                "button",
                { className: "btn", onClick: () => go("settings") },
                h(SlidersHorizontal, null),
                "Правила планирования",
              ),
          ),
        ),
        !data.department.length && page !== "departments"
          ? h(
              "div",
              { className: "empty panel" },
              h(CalendarDays, null),
              h("h2", null, "Начните с команды"),
              h("p", null, "Загрузите книгу Excel или создайте первый отдел."),
              h(
                "div",
                { className: "actions" },
                imports,
                h(
                  "button",
                  {
                    className: "btn primary",
                    onClick: () => open("departments"),
                  },
                  "Создать отдел",
                ),
              ),
            )
          : page === "schedule"
            ? h(Schedule, null)
            : label[page]
              ? h(Directory, { key: page })
              : page === "coverage"
                ? h(Coverage, null)
                : page === "workload"
                  ? h(Workload, { key: dep + date + data.revision })
                  : h(Settings, { key: dep + "-" + data.revision }),
      ),
      toast && h("div", { className: "toast" }, h(Check, { size: 18 }), toast),
      popup &&
        (popup.kind === "help"
          ? h(Help, null)
          : popup.kind === "interval"
            ? h(IntervalModal, null)
            : ["shift", "available", "bulk"].includes(popup.kind)
              ? h(ScheduleModal, { key: popup.kind })
              : ["import", "export", "plan"].includes(popup.kind)
                ? h(Transfer, null)
                : h(RecordModal, { key: popup.kind })),
    ),
  );
}
mount(App);
