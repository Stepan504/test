import { h, fragment } from "./dom.js";
import { useState, useMemo } from "./dom.js";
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
  ChartPie,
  X,
} from "./icons.js";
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
  toggle,
} from "./lib.js";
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
  return h(
    "div",
    { className: "stats" },
    cards.map(([Icon, label, num, color, fn]) =>
      h(
        "button",
        { onClick: fn, className: "stat panel", key: label },
        h("span", { className: "statIcon " + color }, h(Icon, { size: 22 })),
        h("span", null, h("small", null, label), h("strong", null, num)),
        color === "orange" &&
          r.percent != null &&
          h("span", {
            className: "ring",
            style: {
              background:
                "conic-gradient(#f6a442 " + r.percent + "%, #fbeddc 0)",
            },
          }),
      ),
    ),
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
  return h(
    "div",
    { className: "month panel" },
    days.map((x) => h("b", { key: x }, x)),
    Array.from({ length: dow(ds[0]) }, (_, i) => h("span", { key: i })),
    ds.map((d) => {
      let r = report.daily[d];
      return h(
        "button",
        {
          key: d,
          title: "Открыть график на " + pretty(d),
          onClick: () => {
            setDate(d);
            setMode("day");
          },
          className: d === today ? "current" : "",
        },
        h("b", null, Number(d.slice(8))),
        h(
          "span",
          {
            className: !r?.known
              ? "muted"
              : r.peak
                ? "red"
                : r.surplus
                  ? "blueText"
                  : "good",
          },
          !r?.known
            ? "—"
            : r.peak
              ? "−" + r.peak
              : r.surplus
                ? "+" + r.surplus
                : r.percent == null
                  ? "0"
                  : "100%",
          r?.known && r?.missing ? " *" : "",
        ),
      );
    }),
    Array.from({ length: 6 - dow(ds.at(-1)) }, (_, i) =>
      h("span", { key: "end" + i }),
    ),
    h(
      "p",
      null,
      "Пик дефицита (−) или избытка (+) за день. Звёздочкой отмечены неполные данные. Нажмите на дату, чтобы открыть смены.",
    ),
  );
}
export function line(s, t) {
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
    [selected, select] = useState([]);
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
    if (day) {
      for (const s of data.work_schedule)
        if (
          s.date === date &&
          s.status === "WORK" &&
          (!dep || s.department_id === dep)
        ) {
          first = Math.min(first, mins(s.shift_start));
          last = Math.max(last, mins(s.shift_end) - 30);
        }
    }
    return Array.from({ length: 1 + (last - first) / 30 }, (_, i) =>
      time(first + i * 30),
    );
  }, [data, day, date, dep]);
  const openDay = (d) => {
    setDate(d);
    setMode("day");
  };
  const all = rows.length && chosen.length === rows.length;
  const summary = mode === "day" ? times : ds;
  return h(
    fragment,
    null,
    h(Stats, null),
    h(Period, null),
    month && h(Month, null),
    h(
      "section",
      { className: "panel roster " + mode },
      h(
        "div",
        { className: "filters" },
        h(SearchBox, { value: filter, set: setFilter }),
        h(DepartmentFilter, null),
        h(Select, {
          list: { 0: "Все статусы", ...kinds },
          value: status,
          label: "Статус дня",
          icon: SlidersHorizontal,
          onChange: setStatus,
        }),
        only > 0 &&
          h(
            "button",
            { className: "tag", onClick: reset },
            "Сбросить ",
            h(X, { size: 14 }),
          ),
        h(
          "button",
          { className: "btn mass", onClick: () => open("bulk", { chosen }) },
          h(PenLine, null),
          "Массовое изменение",
          chosen.length ? " (" + chosen.length + ")" : "",
        ),
      ),
      h(
        "div",
        { className: "scroll" },
        h(
          "table",
          {
            className: "gridTable",
            style: day ? { minWidth: 320 + times.length * 42 } : void 0,
          },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h(
                "th",
                { className: "stickyCol" },
                h(
                  "div",
                  { className: "who" },
                  h("input", {
                    "aria-label": "Выбрать всех",
                    type: "checkbox",
                    checked: !!all,
                    onChange: () => select(all ? [] : rows.map((e) => e.id)),
                  }),
                  h(
                    "button",
                    { onClick: () => sort(!reverse) },
                    "Сотрудник ",
                    h(ArrowUpDown, { size: 14 }),
                  ),
                ),
              ),
              summary.map((x, i) =>
                day
                  ? h("th", { key: x, className: "slot" }, x)
                  : h(
                      "th",
                      { key: x, className: x === data.today ? "now" : "" },
                      h(
                        "button",
                        {
                          onClick: () => openDay(x),
                          className: "dayName " + (dow(x) > 4 ? "weekend" : ""),
                        },
                        week && days[dow(x)],
                        h("span", null, Number(x.slice(8))),
                      ),
                    ),
              ),
              h("th", { className: "total" }, "Итого"),
            ),
            day &&
              h(
                "tr",
                { className: "coverRow" },
                h(
                  "th",
                  { className: "stickyCol" },
                  h(
                    "button",
                    { onClick: () => go("coverage") },
                    "На линии / нужно ",
                    h(ChevronRight, { size: 14 }),
                  ),
                ),
                times.map((t) => {
                  let v = series.find((s) => s.t === t);
                  return h(
                    "th",
                    { key: t },
                    h(
                      "button",
                      {
                        className: v?.deficit ? "red" : "good",
                        onClick: () => open("interval", { t }),
                      },
                      v?.online ?? 0,
                      "/",
                      v?.need ?? "–",
                      v?.partial ? "*" : "",
                    ),
                  );
                }),
                h("th", null, percent(data.report.percent)),
              ),
          ),
          h(
            "tbody",
            null,
            rows.map((e) => {
              const get = (d) => {
                let x = sh[e.id + "/" + d];
                return dep && x?.department_id !== dep ? null : x;
              };
              const s = get(date),
                edit = (d) => open("shift", { e, d });
              return h(
                "tr",
                {
                  key: e.id,
                  className: chosen.includes(e.id) ? "chosen" : "",
                },
                h(
                  "td",
                  { className: "stickyCol" },
                  h(
                    "div",
                    { className: "who" },
                    h("input", {
                      type: "checkbox",
                      "aria-label": "Выбрать " + e.full_name,
                      checked: chosen.includes(e.id),
                      onChange: () => select(toggle(chosen, e.id)),
                    }),
                    h(Person, { e }),
                  ),
                ),
                day && s?.status !== "WORK"
                  ? h(
                      "td",
                      { colSpan: times.length },
                      h(
                        "button",
                        { className: "cell", onClick: () => edit(date) },
                        h(Block, { s }),
                      ),
                    )
                  : summary.map((x, i) => {
                      const d = day ? date : x,
                        r = get(d),
                        st = r?.status || "UNKNOWN";
                      const type = day ? line(r, x) : "";
                      return h(
                        "td",
                        { key: x, className: x === data.today ? "now" : "" },
                        h(
                          "button",
                          {
                            className: "cell " + type,
                            onClick: () => edit(d),
                            title:
                              fullnameText(e, d, r) + (day ? " · " + x : ""),
                          },
                          week
                            ? h(Block, { s: r })
                            : month
                              ? h(
                                  "span",
                                  { className: "dot " + st },
                                  st === "WORK"
                                    ? fmt(hours(r))
                                    : st === "UNKNOWN"
                                      ? "—"
                                      : kinds[st][0],
                                  r?.is_fixed
                                    ? h(LockKeyhole, { size: 10 })
                                    : null,
                                )
                              : type === "pause"
                                ? ""
                                : x === r?.shift_start
                                  ? r?.is_fixed
                                    ? h(LockKeyhole, {
                                        className: "mx-auto",
                                        size: 13,
                                      })
                                    : x
                                  : "",
                        ),
                      );
                    }),
                h(
                  "td",
                  { className: "total" },
                  fmt(ds.reduce((n, d) => n + hours(get(d)), 0)),
                  " ч",
                ),
              );
            }),
          ),
        ),
        !rows.length &&
          h(
            "div",
            { className: "empty" },
            h(UsersRound, null),
            h("h3", null, "Сотрудники не найдены"),
            h(
              "button",
              { className: "btn", onClick: reset },
              "Сбросить фильтры",
            ),
          ),
      ),
      h(
        "div",
        { className: "legend" },
        ["WORK", "DAY_OFF", "VACATION", "SICK_LEAVE", "UNKNOWN"].map((k) =>
          h("span", { key: k }, h("i", { className: k }), kinds[k]),
        ),
        day && h("span", null, h("i", { className: "pause" }), "Перерыв"),
        h("span", null, h(LockKeyhole, { size: 13 }), "Зафиксировано"),
        h("span", { className: "push" }, rows.length, " из ", people.length),
      ),
    ),
    data.dirty &&
      h(
        "button",
        { onClick: () => open("plan"), className: "stale" },
        h(RefreshCw, { size: 14 }),
        "Есть изменения для перепланирования ",
        h(ChevronRight, { size: 14 }),
      ),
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
