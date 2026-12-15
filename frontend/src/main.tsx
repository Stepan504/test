import React, { useEffect, useState, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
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
  Clock3,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronsUpDown,
  SlidersHorizontal,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import {
  api,
  ctx,
  Mode,
  iso,
  period,
  Row,
  pairs,
  sortDays,
  byName,
} from "./lib";
import Schedule from "./Schedule";
import { Directory, RecordModal } from "./Directory";
import { Coverage, Workload, IntervalModal, Settings } from "./Analytics";
import { ScheduleModal, Transfer, Help } from "./Dialogs";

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
    [view, setMode] = useState<Mode>("week");
  const [dep, setD] = useState(0),
    [filter, setFilter] = useState(""),
    [status, setStatus] = useState("0"),
    [only, setOnly] = useState(0);
  const [data, setData] = useState<Row | null>(null),
    [loaded, setLoaded] = useState(""),
    [error, setError] = useState(""),
    [seq, reload] = useState(0);
  const [popup, show] = useState<Row | null>(null),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [toast, note] = useState("");
  const [mobile, menu] = useState(false),
    [compact, collapse] = useState(false);
  const mode: Mode = page === "workload" ? "day" : view;
  const ds = useMemo(() => period(date, mode), [date, mode]);
  const start = ds[0],
    end = ds.at(-1)!;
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
  const setDep = (d: number) => {
    setD(d);
    setOnly(0);
  };
  const close = () => {
    show(null);
    setErr("");
  };
  const open = (kind: string, p: Row = {}) => {
    menu(false);
    setErr("");
    show({ kind, ...p });
  };
  function go(p: string, d = dep, person = 0) {
    close();
    menu(false);
    reset();
    setOnly(person);
    if (["workload", "settings"].includes(p) && !d)
      d =
        data!.department.find((x) => x.is_active)?.id ||
        data!.department[0]?.id ||
        0;
    setD(d);
    setPage(p);
  }
  async function send(
    url: string,
    body: any,
    method = "PUT",
    message = "Изменения сохранены",
    after?: any,
    refresh = true,
  ) {
    setBusy(true);
    setErr("");
    try {
      let res = await api(
        url + (url.includes("?") ? "&" : "?") + "rev=" + data!.revision,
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
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (error)
    return (
      <div className="loading">
        {error}
        <button
          className="btn"
          onClick={() => {
            setError("");
            reload((x) => x + 1);
          }}
        >
          Повторить
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="loading">
        <span className="spinner" />
        Загрузка графика…
      </div>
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
  function Item({ id }: { id: string }) {
    const [Icon, name] = nav[id];
    return (
      <button
        title={name}
        onClick={() => go(id)}
        className={"navLink " + (page === id ? "active" : "")}
      >
        <Icon size={19} />
        <span>{name}</span>
        {id === "employees" && <small>{data!.employee.length}</small>}
      </button>
    );
  }
  const imports = (
    <button className="btn" onClick={() => open("import")}>
      <Upload />
      Импорт Excel
    </button>
  );
  const exports = (
    <button className="btn" onClick={() => open("export")}>
      <Download />
      Экспорт
    </button>
  );
  return (
    <ctx.Provider value={context}>
      <div
        className={
          "app " + (compact ? "compact " : "") + (mobile ? "mobile" : "")
        }
      >
        {mobile && <div className="shade" onClick={() => menu(false)} />}
        <aside>
          <div className="brand">
            <svg viewBox="0 0 36 36" width="36" height="36" fill="none">
              <rect width="36" height="36" rx="11" fill="#6a50ef" />
              <g stroke="white" strokeWidth="4.3" strokeLinecap="round">
                <path d="M8.8 21.7 12.5 12.8" />
                <path d="M14.4 26.4 21.6 9.6" />
                <path d="M23.5 23.2 27.2 14.3" />
              </g>
            </svg>
            <strong>Смена</strong>
            <span>WFM</span>
            <button
              aria-label="Закрыть меню"
              className="hamburger"
              onClick={() => menu(false)}
            >
              <X />
            </button>
          </div>
          <nav>
            <h4>Планирование</h4>
            <Item id="schedule" />
            <Item id="workload" />
            <Item id="coverage" />
            <h4>Справочники</h4>
            <Item id="employees" />
            <Item id="departments" />
            <Item id="templates" />
          </nav>
          <div className="sideEnd">
            <Item id="settings" />
            <button
              className="navLink"
              title="Справка"
              onClick={() => open("help")}
            >
              <CircleHelp size={19} />
              <span>Справка</span>
            </button>
            <div className="collapseRow">
              <button
                className="navLink"
                title={compact ? "Развернуть меню" : "Свернуть меню"}
                onClick={() => collapse(!compact)}
              >
                {compact ? (
                  <PanelLeftOpen size={19} />
                ) : (
                  <PanelLeftClose size={19} />
                )}
                <span>Свернуть меню</span>
              </button>
            </div>
          </div>
        </aside>
        <main>
          <header>
            <div className="flex items-center gap-3">
              <button
                className="hamburger"
                aria-label="Открыть меню"
                onClick={() => menu(true)}
              >
                <Menu />
              </button>
              <h1>{nav[page][1]}</h1>
            </div>
            <div className="actions">
              {["schedule", "employees"].includes(page) && imports}
              {["schedule", "coverage"].includes(page) && exports}
              {page === "schedule" && (
                <button className="btn primary" onClick={() => open("plan")}>
                  <Sparkles />
                  Автопланирование
                </button>
              )}
              {label[page] && (
                <button className="btn primary" onClick={() => open(page)}>
                  <Plus />
                  {label[page]}
                </button>
              )}
              {page === "workload" && (
                <button className="btn" onClick={() => go("settings")}>
                  <SlidersHorizontal />
                  Правила планирования
                </button>
              )}
            </div>
          </header>
          {!data.department.length && page !== "departments" ? (
            <div className="empty panel">
              <CalendarDays />
              <h2>Начните с команды</h2>
              <p>Загрузите книгу Excel или создайте первый отдел.</p>
              <div className="actions">
                {imports}
                <button
                  className="btn primary"
                  onClick={() => open("departments")}
                >
                  Создать отдел
                </button>
              </div>
            </div>
          ) : page === "schedule" ? (
            <Schedule />
          ) : label[page] ? (
            <Directory key={page} />
          ) : page === "coverage" ? (
            <Coverage />
          ) : page === "workload" ? (
            <Workload key={dep + date + data.revision} />
          ) : (
            <Settings key={dep + "-" + data.revision} />
          )}
        </main>
        {toast && (
          <div className="toast">
            <Check size={18} />
            {toast}
          </div>
        )}
        {popup &&
          (popup.kind === "help" ? (
            <Help />
          ) : popup.kind === "interval" ? (
            <IntervalModal />
          ) : ["shift", "available", "bulk"].includes(popup.kind) ? (
            <ScheduleModal key={popup.kind} />
          ) : ["import", "export", "plan"].includes(popup.kind) ? (
            <Transfer />
          ) : (
            <RecordModal key={popup.kind} />
          ))}
      </div>
    </ctx.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
