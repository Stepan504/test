import { useState, useMemo } from "react";
import {
  UsersRound,
  CalendarCheck2,
  Clock3,
  ArrowUpDown,
  SlidersHorizontal,
  PenLine,
  LockKeyhole,
  ChevronRight,
  RefreshCw,
  CalendarDays,
  ChartPie,
  X,
  ChevronDown,
  Plus,
} from "lucide-react";
import {
  Period,
  useApp,
  DepartmentFilter,
  Select,
  SearchBox,
  kinds,
  Block,
  Person,
  fmt,
  hours,
  percent,
  days,
  dow,
  pretty,
  mins,
  time,
  Row,
  toggle,
} from "./lib";

function Stats() {
  const {
    data: { report: r },
    go,
    open,
  } = useApp();
  const cards = [
    [UsersRound, "Сотрудники", fmt(r.people), "violet", () => go("employees")],
    [
      CalendarCheck2,
      "Рабочие смены",
      fmt(r.counts.WORK || 0),
      "blue",
      () => open("summary"),
    ],
    [
      Clock3,
      "Рабочие часы",
      fmt((r.counts.minutes || 0) / 60),
      "green",
      () => open("summary"),
    ],
    [ChartPie, "Покрытие", percent(r.percent), "orange", () => go("coverage")],
  ];
  return (
    <div className="stats">
      {cards.map(([Icon, label, num, color, fn]: any) => (
        <button onClick={fn} className="stat panel" key={label}>
          <span className={"statIcon " + color}>
            <Icon size={22} />
          </span>
          <span>
            <small>{label}</small>
            <strong>{num}</strong>
          </span>
          {color === "orange" && r.percent != null && (
            <span
              className="ring"
              style={{
                background:
                  "conic-gradient(#f6a442 " + r.percent + "%, #fbeddc 0)",
              }}
            />
          )}
        </button>
      ))}
    </div>
  );
}
function Month() {
  const {
    ds,
    data: { report, today },
    setDate,
    setMode,
    go,
  } = useApp();
  return (
    <div className="month panel">
      {days.map((x) => (
        <b key={x}>{x}</b>
      ))}
      {Array.from({ length: dow(ds[0]) }, (_, i) => (
        <span key={i} />
      ))}
      {ds.map((d) => {
        let r = report.daily[d];
        return (
          <button
            key={d}
            title={"Открыть график на " + pretty(d)}
            onClick={() => {
              setDate(d);
              setMode("day");
            }}
            className={d === today ? "current" : ""}
          >
            <b>{Number(d.slice(8))}</b>
            <span
              className={
                !r?.known
                  ? "muted"
                  : r.peak
                    ? "red"
                    : r.surplus
                      ? "blueText"
                      : "good"
              }
            >
              {!r?.known
                ? "—"
                : r.peak
                  ? "−" + r.peak
                  : r.surplus
                    ? "+" + r.surplus
                    : r.percent == null
                      ? "0"
                      : "100%"}
              {r?.known && r?.missing ? " *" : ""}
            </span>
          </button>
        );
      })}
      {Array.from({ length: 6 - dow(ds.at(-1)) }, (_, i) => (
        <span key={"end" + i} />
      ))}
      <p>
        Пик дефицита (−) или избытка (+) за день. Звёздочкой отмечены неполные
        данные. Нажмите на дату, чтобы открыть смены.
      </p>
    </div>
  );
}
export function line(s: Row | undefined, t: string) {
  if (s?.status !== "WORK") return s?.status || "UNKNOWN";
  if (t < s.shift_start || t >= s.shift_end) return "outside";
  if (s.break_start && s.break_start <= t && t < s.break_end) return "pause";
  return "online";
}
export default function Schedule() {
  const {
    mode,
    ds,
    people,
    sh,
    data,
    date,
    setDate,
    setMode,
    dep,
    only,
    filter,
    setFilter,
    status,
    setStatus,
    open,
    go,
    reset,
    loaded,
  } = useApp();
  const [reverse, sort] = useState(false),
    [selected, select] = useState<number[]>([]);
  const week = mode === "week",
    day = mode === "day",
    month = mode === "month";
  const rows = people.filter(
    (e) =>
      (!dep ||
        e.department_id === dep ||
        ds.some((d) => sh[e.id + "/" + d]?.department_id === dep)) &&
      (!only || e.id === only) &&
      e.full_name.toLowerCase().includes(filter.toLowerCase().trim()) &&
      (e.is_active || ds.some((d) => sh[e.id + "/" + d])) &&
      (status === "0" ||
        ds.some((d) => (sh[e.id + "/" + d]?.status || "UNKNOWN") === status)),
  );
  if (reverse) rows.reverse();
  const chosen = rows.filter((e) => selected.includes(e.id)).map((e) => e.id);
  const series = data.report.series;
  const times = useMemo(() => {
    if (!series.length) return [];
    let first = mins(series[0].t),
      last = mins(series.at(-1).t);
    if (day)
      for (const s of data.work_schedule)
        if (
          s.date === date &&
          s.status === "WORK" &&
          (!dep || s.department_id === dep)
        ) {
          first = Math.min(first, mins(s.shift_start));
          last = Math.max(last, mins(s.shift_end) - 30);
        }
    return Array.from({ length: 1 + (last - first) / 30 }, (_, i) =>
      time(first + i * 30),
    );
  }, [data, day, date, dep]);
  const openDay = (d: string) => {
    setDate(d);
    setMode("day");
  };
  const all = rows.length && chosen.length === rows.length;
  const summary = mode === "day" ? times : ds;
  return (
    <>
      <Stats />
      <Period />
      {month && <Month />}
      <section className={"panel roster " + mode}>
        <div className="filters">
          <SearchBox value={filter} set={setFilter} />
          <DepartmentFilter />
          <Select
            list={{ 0: "Все статусы", ...kinds }}
            value={status}
            label="Статус дня"
            icon={SlidersHorizontal}
            onChange={setStatus}
          />
          {only > 0 && (
            <button className="tag" onClick={reset}>
              Сбросить <X size={14} />
            </button>
          )}
          <button className="btn mass" onClick={() => open("bulk", { chosen })}>
            <PenLine />
            Массовое изменение{chosen.length ? " (" + chosen.length + ")" : ""}
          </button>
        </div>
        <div className="scroll">
          <table
            className="gridTable"
            style={day ? { minWidth: 320 + times.length * 42 } : undefined}
          >
            <thead>
              <tr>
                <th className="stickyCol">
                  <div className="who">
                    <input
                      aria-label="Выбрать всех"
                      type="checkbox"
                      checked={!!all}
                      onChange={() => select(all ? [] : rows.map((e) => e.id))}
                    />
                    <button onClick={() => sort(!reverse)}>
                      Сотрудник <ArrowUpDown size={14} />
                    </button>
                  </div>
                </th>
                {summary.map((x, i) =>
                  day ? (
                    <th key={x} className="slot">
                      {x}
                    </th>
                  ) : (
                    <th key={x} className={x === data.today ? "now" : ""}>
                      <button
                        onClick={() => openDay(x)}
                        className={"dayName " + (dow(x) > 4 ? "weekend" : "")}
                      >
                        {week && days[dow(x)]}
                        <span>{Number(x.slice(8))}</span>
                      </button>
                    </th>
                  ),
                )}
                <th className="total">Итого</th>
              </tr>
              {day && (
                <tr className="coverRow">
                  <th className="stickyCol">
                    <button onClick={() => go("coverage")}>
                      На линии / нужно <ChevronRight size={14} />
                    </button>
                  </th>
                  {times.map((t) => {
                    let v = series.find((s) => s.t === t);
                    return (
                      <th key={t}>
                        <button
                          className={v?.deficit ? "red" : "good"}
                          onClick={() => open("interval", { t })}
                        >
                          {v?.online ?? 0}/{v?.need ?? "–"}
                          {v?.partial ? "*" : ""}
                        </button>
                      </th>
                    );
                  })}
                  <th>{percent(data.report.percent)}</th>
                </tr>
              )}
            </thead>
            <tbody>
              {rows.map((e) => {
                const get = (d: string) => {
                  let x = sh[e.id + "/" + d];
                  return dep && x?.department_id !== dep ? null : x;
                };
                const s = get(date),
                  edit = (d: string) => open("shift", { e, d });
                return (
                  <tr
                    key={e.id}
                    className={chosen.includes(e.id) ? "chosen" : ""}
                  >
                    <td className="stickyCol">
                      <div className="who">
                        <input
                          type="checkbox"
                          aria-label={"Выбрать " + e.full_name}
                          checked={chosen.includes(e.id)}
                          onChange={() => select(toggle(chosen, e.id))}
                        />
                        <Person e={e} />
                      </div>
                    </td>
                    {day && s?.status !== "WORK" ? (
                      <td colSpan={times.length}>
                        <button className="cell" onClick={() => edit(date)}>
                          <Block s={s} />
                        </button>
                      </td>
                    ) : (
                      summary.map((x, i) => {
                        const d = day ? date : x,
                          r = get(d),
                          st = r?.status || "UNKNOWN";
                        const type = day ? line(r, x) : "";
                        return (
                          <td key={x} className={x === data.today ? "now" : ""}>
                            <button
                              className={"cell " + type}
                              onClick={() => edit(d)}
                              title={
                                fullnameText(e, d, r) + (day ? " · " + x : "")
                              }
                            >
                              {week ? (
                                <Block s={r} />
                              ) : month ? (
                                <span className={"dot " + st}>
                                  {st === "WORK"
                                    ? fmt(hours(r))
                                    : st === "UNKNOWN"
                                      ? "—"
                                      : kinds[st][0]}
                                  {r?.is_fixed ? (
                                    <LockKeyhole size={10} />
                                  ) : null}
                                </span>
                              ) : type === "pause" ? (
                                ""
                              ) : x === r?.shift_start ? (
                                r?.is_fixed ? (
                                  <LockKeyhole className="mx-auto" size={13} />
                                ) : (
                                  x
                                )
                              ) : (
                                ""
                              )}
                            </button>
                          </td>
                        );
                      })
                    )}
                    <td className="total">
                      {fmt(ds.reduce((n, d) => n + hours(get(d)), 0))} ч
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && (
            <div className="empty">
              <UsersRound />
              <h3>Сотрудники не найдены</h3>
              <button className="btn" onClick={reset}>
                Сбросить фильтры
              </button>
            </div>
          )}
        </div>
        <div className="legend">
          {["WORK", "DAY_OFF", "VACATION", "SICK_LEAVE", "UNKNOWN"].map((k) => (
            <span key={k}>
              <i className={k} />
              {kinds[k]}
            </span>
          ))}
          {day && (
            <span>
              <i className="pause" />
              Перерыв
            </span>
          )}
          <span>
            <LockKeyhole size={13} />
            Зафиксировано
          </span>
          <span className="push">
            {rows.length} из {people.length}
          </span>
        </div>
      </section>
      {data.dirty && (
        <button onClick={() => open("plan")} className="stale">
          <RefreshCw size={14} />
          Есть изменения для перепланирования <ChevronRight size={14} />
        </button>
      )}
    </>
  );
}
function fullnameText(e, d, s) {
  return (
    e.full_name +
    " · " +
    pretty(d) +
    " · " +
    (s?.status === "WORK"
      ? s.shift_start +
        "–" +
        s.shift_end +
        (s.break_start
          ? " · Перерыв " + s.break_start + "–" + s.break_end
          : "") +
        (s.is_fixed ? " · Зафиксировано" : "")
      : kinds[s?.status || "UNKNOWN"])
  );
}
