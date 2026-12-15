import { h, fragment } from "./dom.js";
import { Graph } from "./graph.js";
import { useEffect, useState } from "./dom.js";
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Save,
  Sparkles,
  ChartPie,
  TrendingDown,
  TrendingUp,
} from "./icons.js";
import {
  api,
  useApp,
  useFields,
  Field,
  Tick,
  Period,
  Modal,
  DepartmentFilter,
  Person,
  fmt,
  time,
  mins,
  percent,
  pretty,
} from "./lib.js";
import { line } from "./Schedule.js";
function Notice() {
  const { err, data } = useApp();
  return err
    ? h("p", { className: "error" }, err)
    : data.dirty
      ? h(
          "p",
          { className: "muted" },
          "После изменений проверьте график и запустите планирование.",
        )
      : null;
}
function Aht({ v, put }) {
  return h(
    "div",
    { className: "two" },
    h(
      Field,
      { label: "Обработка звонка, сек" },
      h("input", {
        type: "number",
        min: "1",
        max: "7200",
        required: true,
        value: v.aht_seconds,
        onChange: (x) => put({ aht_seconds: x.target.value }),
      }),
    ),
    h(
      Field,
      { label: "Целевая загрузка, %" },
      h("input", {
        type: "number",
        step: ".01",
        min: "1",
        max: "100",
        required: true,
        value: v.percent,
        onChange: (x) => put({ percent: x.target.value }),
      }),
    ),
  );
}
export function Settings() {
  const { rules, dep, send, busy } = useApp();
  const rule = rules[dep];
  const [v, put] = useFields({
    ...rule,
    percent: +(rule.target_occupancy * 100).toFixed(2),
  });
  return h(
    fragment,
    null,
    h(
      "div",
      { className: "flex items-center gap-4" },
      h(DepartmentFilter, { all: false }),
      h("h3", null, "Правила планирования"),
    ),
    h(
      "form",
      {
        className: "settings panel",
        onSubmit: (e) => {
          e.preventDefault();
          send("planning-rules/" + dep, {
            ...v,
            max_weekly_work_minutes: v.max_weekly_work_minutes || null,
            target_occupancy: v.percent / 100,
          });
        },
      },
      h("h3", null, "Часы работы отдела"),
      h(
        "div",
        { className: "two" },
        ["operating_start", "operating_end"].map((k, i) =>
          h(
            Field,
            { key: k, label: i ? "Окончание" : "Начало" },
            h("input", {
              type: "time",
              step: 1800,
              required: true,
              value: v[k],
              onChange: (e) => put({ [k]: e.target.value }),
            }),
          ),
        ),
      ),
      h(Aht, { v, put }),
      h("h3", null, "Смены и перерывы"),
      h(
        "div",
        { className: "two" },
        Object.entries({
          min_shift_minutes: "Мин. смена с перерывом",
          max_shift_minutes: "Макс. смена с перерывом",
          min_break_minutes: "Мин. перерыв",
          max_break_minutes: "Макс. перерыв",
          min_work_before_break: "Мин. работа до перерыва",
          min_work_after_break: "Мин. работа после перерыва",
          max_weekly_work_minutes: "Лимит работы в неделю",
        }).map(([k, label]) =>
          h(
            Field,
            { key: k, label: label + ", мин" },
            h("input", {
              type: "number",
              min: k.startsWith("max_week") ? 30 : 0,
              max: k.startsWith("max_week") ? 10080 : 1440,
              required: !k.startsWith("max_week"),
              step: 30,
              placeholder: "Без ограничения",
              value: v[k] ?? "",
              onChange: (e) => put({ [k]: e.target.value }),
            }),
          ),
        ),
      ),
      h(
        Tick,
        {
          value: v.allow_shift_movement,
          set: (allow_shift_movement) => put({ allow_shift_movement }),
        },
        "Перемещать смену в пределах доступности",
      ),
      h(
        Tick,
        {
          value: v.allow_break_movement,
          set: (allow_break_movement) => put({ allow_break_movement }),
        },
        "Перемещать перерыв внутри смены",
      ),
      h(Notice, null),
      h(
        "button",
        { disabled: busy, className: "btn primary" },
        h(Save, null),
        "Сохранить правила",
      ),
    ),
  );
}
export function Workload() {
  const { dep, rules, data, date, send, busy, go } = useApp();
  const r = rules[dep];
  const list = data.workload.filter(
    (x) => x.department_id === dep && x.date === date,
  );
  const times = Array.from(
    {
      length: Math.ceil((mins(r.operating_end) - mins(r.operating_start)) / 60),
    },
    (_, i) => time(mins(r.operating_start) + i * 60),
  );
  const [v, put] = useFields({
    mode: list[0]?.source_type || "MANUAL",
    percent: +(100 * r.target_occupancy).toFixed(2),
    aht_seconds: r.aht_seconds,
    manual: list[0]?.required_employees ?? "",
    calls: times.map(
      (t) => list.find((x) => x.interval_start === t)?.forecast_calls ?? "",
    ),
  });
  const [calc, setCalc] = useState([]);
  const forecast = v.mode === "FORECAST";
  const payload = {
    date,
    department_id: dep,
    source_type: v.mode,
    values: forecast ? v.calls : [v.manual],
    aht_seconds: v.aht_seconds,
    target_occupancy: v.percent / 100,
  };
  useEffect(() => {
    if (!forecast) return;
    let alive = true;
    let timer = setTimeout(
      () =>
        api("forecast", "POST", {
          ...payload,
          values: v.calls.map((n) => Number(n)),
        })
          .then((n) => alive && setCalc(n))
          .catch(() => alive && setCalc([])),
      180,
    );
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [v]);
  return h(
    fragment,
    null,
    h(
      "div",
      { className: "flex justify-between gap-3 flex-wrap items-center" },
      h(Period, { single: true }),
      h(DepartmentFilter, { all: false }),
    ),
    h(
      "form",
      {
        className: "panel settings",
        onSubmit: (e) => {
          e.preventDefault();
          send("workload", payload);
        },
      },
      h("h2", null, "Потребность в сотрудниках"),
      h(
        "div",
        { className: "switch" },
        h(
          "button",
          {
            type: "button",
            className: !forecast ? "picked" : "",
            onClick: () => put({ mode: "MANUAL" }),
          },
          "Вручную",
        ),
        h(
          "button",
          {
            type: "button",
            className: forecast ? "picked" : "",
            onClick: () => put({ mode: "FORECAST" }),
          },
          "Прогноз звонков",
        ),
      ),
      forecast
        ? h(
            fragment,
            null,
            h(Aht, { v, put }),
            h(
              "p",
              { className: "muted" },
              "Длительность обработки и загрузка применяются ко всем прогнозам отдела.",
            ),
            h(
              "table",
              { className: "list inputs" },
              h(
                "thead",
                null,
                h(
                  "tr",
                  null,
                  h("th", null, "Интервал"),
                  h("th", null, "Звонки"),
                  h("th", null, "Операторы"),
                ),
              ),
              h(
                "tbody",
                null,
                times.map((t, i) =>
                  h(
                    "tr",
                    { key: t },
                    h(
                      "td",
                      null,
                      t,
                      "–",
                      time(Math.min(mins(t) + 60, mins(r.operating_end))),
                    ),
                    h(
                      "td",
                      null,
                      h("input", {
                        "aria-label": "Звонки " + t,
                        type: "number",
                        min: "0",
                        max: "100000",
                        required: true,
                        value: v.calls[i],
                        onChange: (e) =>
                          put({
                            calls: v.calls.map((x, j) =>
                              i === j ? e.target.value : x,
                            ),
                          }),
                      }),
                    ),
                    h("td", null, v.calls[i] === "" ? "—" : (calc[i] ?? "…")),
                  ),
                ),
              ),
            ),
            h(
              "div",
              { className: "note" },
              "Всего звонков",
              " ",
              h("b", null, fmt(v.calls.reduce((a, b) => a + Number(b), 0))),
              " · Пиковая потребность ",
              h("b", null, Math.max(0, ...calc), " чел."),
            ),
          )
        : h(
            fragment,
            null,
            h(
              Field,
              {
                label:
                  "Операторов на линии с " +
                  r.operating_start +
                  " до " +
                  r.operating_end,
              },
              h("input", {
                type: "number",
                required: true,
                min: 0,
                max: 1e5,
                placeholder: "Не задано",
                value: v.manual,
                onChange: (e) => put({ manual: e.target.value }),
              }),
            ),
            h(
              "p",
              { className: "note" },
              "Одно значение действует каждые 30 минут в течение рабочего дня. При сохранении оно заменит предыдущую потребность отдела на выбранную дату.",
            ),
          ),
      h(Notice, null),
      h(
        "div",
        { className: "actions" },
        h(
          "button",
          { disabled: busy, className: "btn primary" },
          h(Save, null),
          "Сохранить",
        ),
        h(
          "button",
          {
            className: "btn",
            type: "button",
            onClick: () => go("coverage", dep),
          },
          "Покрытие",
          h(ArrowRight, null),
        ),
      ),
    ),
  );
}
export function Coverage() {
  const {
    data: { report: r },
    dep,
    go,
    open,
    setMode,
    mode,
    setDate,
    ds,
  } = useApp();
  let day = mode === "day";
  const points = day
    ? r.series
    : Object.entries(r.daily).map(([d, v]) => ({
        ...v,
        day: d,
        t: d.slice(8) + "." + d.slice(5, 7),
      }));
  const select = (x) => {
    if (!x) return;
    if (day) open("interval", { t: x.t });
    else {
      setDate(x.day);
      setMode("day");
    }
  };
  const cards = [
    [ChartPie, "Покрытие", percent(r.percent), "violet"],
    [TrendingDown, "Пик дефицита", r.known ? r.peak + " чел." : "—", "orange"],
    [Clock3, "Дефицит", r.known ? fmt(r.hours) + " чел.·ч" : "—", "blue"],
    [TrendingUp, "Избыток", r.known ? fmt(r.excess) + " чел.·ч" : "—", "green"],
  ];
  return h(
    fragment,
    null,
    h(Period, null),
    h(
      "div",
      { className: "flex justify-between items-center flex-wrap gap-3" },
      h(DepartmentFilter, null),
      h(
        "button",
        { className: "btn primary", onClick: () => open("plan") },
        h(Sparkles, null),
        "Автопланирование",
      ),
    ),
    h(
      "div",
      { className: "stats metrics" },
      cards.map(([Icon, k, v, c]) =>
        h(
          "div",
          { className: "stat panel", key: k },
          h("span", { className: "statIcon " + c }, h(Icon, null)),
          h("span", null, h("small", null, k), h("strong", null, v)),
        ),
      ),
    ),
    r.missing > 0 &&
      h(
        "div",
        { className: "warn" },
        "Для части интервалов нет потребности. Процент рассчитан по известным значениям.",
        " ",
        h(
          "button",
          { className: "link", onClick: () => go("workload") },
          "Заполнить нагрузку",
        ),
      ),
    h(
      "div",
      { className: "panel graph" },
      h(
        "div",
        { className: "flex items-center justify-between flex-wrap gap-3" },
        h("h2", null, day ? "Операторы на линии" : "Покрытие по дням"),
        h(
          "div",
          { className: "keys" },
          h("span", null, day ? "На линии" : "Покрытие, %"),
          day && h("span", null, "Потребность"),
        ),
      ),
      h(Graph, { day, points, select }),
    ),
    h(
      "div",
      { className: "panel scroll" },
      h(
        "table",
        { className: "list clickable" },
        h(
          "thead",
          null,
          h(
            "tr",
            null,
            (day
              ? [
                  "Интервал",
                  "Нужно",
                  "На линии",
                  "Баланс",
                  "Дефицит",
                  "Избыток",
                  "",
                ]
              : [
                  "Дата",
                  "Покрытие",
                  "Пик дефицита",
                  "Дефицит, чел.·ч",
                  "Избыток, чел.·ч",
                  "",
                ]
            ).map((k) => h("th", { key: k }, k)),
          ),
        ),
        h(
          "tbody",
          null,
          points.map((x) =>
            h(
              "tr",
              { key: x.t, onClick: () => select(x) },
              day
                ? h(
                    fragment,
                    null,
                    h(
                      "td",
                      null,
                      x.t,
                      "–",
                      time(mins(x.t) + 30),
                      x.partial ? " *" : "",
                    ),
                    h("td", null, fmt(x.need)),
                    h("td", null, x.online),
                    h(
                      "td",
                      null,
                      x.need == null || x.partial ? "—" : x.online - x.need,
                    ),
                    h(
                      "td",
                      { className: x.deficit ? "red" : "" },
                      fmt(x.deficit),
                    ),
                    h("td", null, fmt(x.surplus)),
                  )
                : h(
                    fragment,
                    null,
                    h("td", null, pretty(x.day, false), x.missing ? " *" : ""),
                    h("td", null, percent(x.percent)),
                    h(
                      "td",
                      { className: x.peak ? "red" : "" },
                      x.known ? x.peak : "—",
                    ),
                    h("td", null, x.known ? fmt(x.hours) : "—"),
                    h("td", null, x.known ? fmt(x.excess) : "—"),
                  ),
              h(
                "td",
                null,
                h(
                  "button",
                  { "aria-label": "Подробнее" },
                  h(ChevronRight, { size: 17 }),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}
export function IntervalModal() {
  const {
    data: { report },
    people,
    deps,
    sh,
    popup: { t },
    date,
    dep,
    open,
  } = useApp();
  const rows = report.intervals.filter((x) => x.interval_start === t);
  const groups = {
    online: "На линии",
    pause: "На перерыве",
    outside: "Вне смены",
    DAY_OFF: "Выходной",
    VACATION: "Отпуск",
    SICK_LEAVE: "Больничный",
    NOT_SCHEDULED: "Без смены",
    UNKNOWN: "Нет данных",
  };
  return h(
    Modal,
    { title: pretty(date, false) + " · " + t + "–" + time(mins(t) + 30) },
    h(
      "div",
      { className: "body" },
      rows.map((x) =>
        h(
          "div",
          { key: x.department_id, className: "valueRow" },
          h("b", null, deps[x.department_id].name),
          h(
            "span",
            null,
            "На линии ",
            x.scheduled_employees,
            " из ",
            x.required_employees ?? "—",
          ),
          h(
            "b",
            { className: x.deficit ? "red" : "good" },
            x.deficit
              ? "−" + x.deficit
              : x.surplus
                ? "+" + x.surplus
                : x.deficit == null
                  ? "—"
                  : "0",
          ),
        ),
      ),
      Object.entries(groups).map(([k, label]) => {
        let list = people.filter((e) => {
          const s = sh[e.id + "/" + date];
          return (
            (e.is_active || s) &&
            (!dep || (s?.department_id ?? e.department_id) === dep) &&
            line(s, t) === k
          );
        });
        return h(
          "details",
          { key: k, className: "groupList", open: k === "online" },
          h("summary", null, label, " (", list.length, ")"),
          list.map((e) =>
            h(
              "div",
              { key: e.id, className: "valueRow" },
              h(Person, { e }),
              h(
                "button",
                {
                  className: "link",
                  onClick: () => open("shift", { e, d: date }),
                },
                "Смена",
                h(ChevronRight, null),
              ),
            ),
          ),
        );
      }),
    ),
  );
}
