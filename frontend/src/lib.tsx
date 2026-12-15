import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import {
  ChevronDown,
  X,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Building2,
  Check,
  LockKeyhole,
  TreePalm,
  Cross,
} from "lucide-react";
export type Row = Record<string, any>;
export type Mode = "day" | "week" | "month";
export const ctx = createContext<Row>({});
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
export const pad = (n: number) => String(n).padStart(2, "0");
export const dateOf = (d: string) => new Date(d + "T12:00:00");
export const iso = (d: Date) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
export function add(d: string, n: number) {
  let v = dateOf(d);
  v.setDate(v.getDate() + n);
  return iso(v);
}
export const dow = (d: string) => (dateOf(d).getDay() + 6) % 7;
export const week = (d: string) =>
  Array.from({ length: 7 }, (_, i) => add(d, i - dow(d)));
export function period(d: string, m: Mode) {
  if (m === "day") return [d];
  if (m === "week") return week(d);
  let v = dateOf(d);
  v.setMonth(v.getMonth() + 1, 0);
  return Array.from(
    { length: v.getDate() },
    (_, i) => d.slice(0, 8) + pad(i + 1),
  );
}
export function pretty(d: string, year = true) {
  let v = dateOf(d);
  return (
    v.getDate() +
    " " +
    monthNames[v.getMonth()] +
    (year ? " " + v.getFullYear() : "")
  );
}
export function title(ds: string[], m: Mode) {
  const a = dateOf(ds[0]),
    b = dateOf(ds.at(-1)!);
  if (m === "month") return months[a.getMonth()] + " " + a.getFullYear();
  if (m === "day") return pretty(ds[0]);
  return (
    (a.getMonth() === b.getMonth()
      ? a.getDate()
      : pretty(ds[0], a.getFullYear() !== b.getFullYear())) +
    " – " +
    pretty(ds.at(-1)!)
  );
}
export const fmt = (n: number) =>
  n?.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) ?? "—";
export const mins = (s: string) =>
  s ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3)) : 0;
export const time = (n: number) => pad(Math.floor(n / 60)) + ":" + pad(n % 60);
export const hours = (s: any) =>
  s?.shift_start
    ? (mins(s.shift_end) -
        mins(s.shift_start) -
        mins(s.break_end) +
        mins(s.break_start)) /
      60
    : 0;
export const fullname = (e: Row) =>
  e.full_name.split(" ").slice(0, 2).join(" ");
export const byName = (a: Row, b: Row) =>
  a.full_name.localeCompare(b.full_name, "ru");
export const pairs = (rows: Row[]) =>
  Object.fromEntries(rows.map((x) => [x.id, x]));
export const sortDays = (rows: Row[]) =>
  Object.fromEntries(rows.map((x) => [x.employee_id + "/" + x.date, x]));
export const toggle = (a: number[], i: number) =>
  a.includes(i) ? a.filter((x) => x !== i) : [...a, i];
export const percent = (n: any) => (n == null ? "—" : fmt(n) + "%");
export async function api(url: string, method = "GET", body?: unknown) {
  let data = body instanceof FormData;
  let res = await fetch("/api/" + url, {
    method,
    headers: body && !data ? { "Content-Type": "application/json" } : {},
    body: data ? (body as FormData) : JSON.stringify(body),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => ({}))).detail ||
        "Сервер недоступен. Повторите попытку.",
    );
  return url.startsWith("export/") ? res.blob() : res.json();
}
export function Avatar({ e }: { e: Row }) {
  return (
    <span className={"avatar a" + ((e.id - 1) % 8)}>
      {e.full_name
        .split(" ")
        .slice(0, 2)
        .map((p) => p[0])
        .join("")}
    </span>
  );
}
export function Person({ e, sub = true }: { e: Row; sub?: boolean }) {
  let { open, deps } = useApp();
  return (
    <button
      className="person"
      onClick={() => open("person", { e })}
      title={e.full_name}
    >
      <Avatar e={e} />
      <span>
        <b>{fullname(e)}</b>
        {sub && <small>{deps[e.department_id].name}</small>}
      </span>
    </button>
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
}: any) {
  let items = Array.isArray(list)
    ? list.map((x) => [x.id, x.name || x.full_name])
    : Object.entries(list);
  const opts = empty ? [[0, empty], ...items] : items;
  return (
    <span className="select">
      {Icon && <Icon size={16} />}
      <span>
        {opts.find(([k]) => String(k) === String(value))?.[1] ?? "Выбрать"}
      </span>
      <select
        disabled={disabled}
        aria-label={label || empty}
        value={value ?? ""}
        onChange={(e) =>
          onChange(
            Array.isArray(list) ? Number(e.target.value) : e.target.value,
          )
        }
      >
        {opts.map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </span>
  );
}
export function SearchBox({ value, set }: { value: string; set: any }) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        aria-label="Поиск сотрудника"
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder="Поиск сотрудника"
      />
      {value && (
        <button aria-label="Очистить" onClick={() => set("")}>
          <X size={15} />
        </button>
      )}
    </label>
  );
}
export function DepartmentFilter({ all = true }) {
  const { dep, setDep, data } = useApp();
  return (
    <Select
      icon={Building2}
      list={data.department}
      value={dep}
      onChange={setDep}
      label="Отдел"
      empty={all ? "Все отделы" : null}
    />
  );
}
export function Period({ single = false }) {
  let { date, setDate, mode, setMode, ds, data } = useApp();
  function move(n: number) {
    if (mode === "month") {
      let d = dateOf(date);
      d.setMonth(d.getMonth() + n, 1);
      setDate(iso(d));
    } else setDate(add(date, n * (mode === "day" ? 1 : 7)));
  }
  return (
    <div className="period flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="arrows">
          <button aria-label="Назад" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Вперёд" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
        <label className="datePicker">
          <CalendarDays size={18} />
          {title(ds, mode)}
          <ChevronDown size={16} />
          <input
            type="date"
            aria-label="Перейти к дате"
            value={date}
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
        </label>
        <button className="btn today" onClick={() => setDate(data.today)}>
          Сегодня
        </button>
      </div>
      {!single && (
        <div className="switch">
          {Object.entries({ day: "День", week: "Неделя", month: "Месяц" }).map(
            ([m, v]) => (
              <button
                key={m}
                className={m === mode ? "picked" : ""}
                onClick={() => setMode(m)}
              >
                {v}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
export function Block({ s, small = false }: { s?: Row; small?: boolean }) {
  let kind = s?.status || "UNKNOWN";
  return (
    <span className={"block " + kind + (small ? " small" : "")}>
      {kind === "WORK" ? (
        <>
          <strong>
            {s!.shift_start}–{s!.shift_end}
          </strong>
          <span>
            {s?.is_fixed ? <LockKeyhole size={11} /> : null}
            {fmt(hours(s))} ч
          </span>
        </>
      ) : (
        <>
          {kind === "VACATION" ? (
            <TreePalm size={15} />
          ) : kind === "SICK_LEAVE" ? (
            <Cross size={14} />
          ) : null}
          {kind === "UNKNOWN" ? "—" : kinds[kind]}
        </>
      )}
    </span>
  );
}
export function Modal({ title, children, wide = false }: any) {
  let { close, busy } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close();
      }}
    >
      <div className="modalBox">
        <div className="modalHead">
          <h2>{title}</h2>
          <button
            className="mini"
            onClick={close}
            disabled={busy}
            aria-label="Закрыть"
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Footer({
  submit = "Сохранить",
  disabled = false,
  extra = null,
}: any) {
  const { close, busy, err } = useApp();
  return (
    <>
      {err && (
        <div role="alert" className="error">
          {err}
        </div>
      )}
      <div className="modalFoot">
        {extra}
        <div className="grow" />
        <button className="btn" type="button" onClick={close} disabled={busy}>
          Отмена
        </button>
        <button
          type="submit"
          className="btn primary"
          disabled={disabled || busy}
        >
          {busy ? "Обработка…" : submit}
        </button>
      </div>
    </>
  );
}
export function Field({ label, children }: any) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Dates({ v, put }: any) {
  return (
    <div className="two">
      <Field label="С даты">
        <input
          type="date"
          required
          value={v.date_from}
          onChange={(e) => put({ date_from: e.target.value })}
        />
      </Field>
      <Field label="По дату">
        <input
          type="date"
          required
          min={v.date_from}
          value={v.date_to}
          onChange={(e) => put({ date_to: e.target.value })}
        />
      </Field>
    </div>
  );
}
export function Tick({ value, set, children }: any) {
  return (
    <label className="tick">
      <input
        type="checkbox"
        checked={!!value}
        onChange={(e) => set(e.target.checked)}
      />
      {children}
    </label>
  );
}
export function useFields(initial: Row): [Row, (p: Row) => void] {
  let [v, set] = useState<Row>(initial);
  return [v, (p) => set((x) => ({ ...x, ...p }))];
}
