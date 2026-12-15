import { useEffect, useState } from "react";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
} from "recharts";
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Save,
  Settings2,
  Sparkles,
  UserRoundCheck,
  UsersRound,
  ChartPie,
  TrendingDown,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import {
  api,
  Row,
  Select,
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
  kinds,
} from "./lib";
import { line } from "./Schedule";
function Notice() {
  const { err, data } = useApp();
  return err ? (
    <p className="error">{err}</p>
  ) : data.dirty ? (
    <p className="muted">
      После изменений проверьте график и запустите планирование.
    </p>
  ) : null;
}
function Aht({ v, put }: any) {
  return (
    <div className="two">
      <Field label="Обработка звонка, сек">
        <input
          type="number"
          min="1"
          max="7200"
          required
          value={v.aht_seconds}
          onChange={(x) => put({ aht_seconds: x.target.value })}
        />
      </Field>
      <Field label="Целевая загрузка, %">
        <input
          type="number"
          step=".01"
          min="1"
          max="100"
          required
          value={v.percent}
          onChange={(x) => put({ percent: x.target.value })}
        />
      </Field>
    </div>
  );
}
export function Settings() {
  const { rules, dep, send, busy } = useApp();
  const rule = rules[dep];
  const [v, put] = useFields({
    ...rule,
    percent: +(rule.target_occupancy * 100).toFixed(2),
  });
  return (
    <>
      <div className="flex items-center gap-4">
        <DepartmentFilter all={false} />
        <h3>Правила планирования</h3>
      </div>
      <form
        className="settings panel"
        onSubmit={(e) => {
          e.preventDefault();
          send("planning-rules/" + dep, {
            ...v,
            max_weekly_work_minutes: v.max_weekly_work_minutes || null,
            target_occupancy: v.percent / 100,
          });
        }}
      >
        <h3>Часы работы отдела</h3>
        <div className="two">
          {["operating_start", "operating_end"].map((k, i) => (
            <Field key={k} label={i ? "Окончание" : "Начало"}>
              <input
                type="time"
                step={1800}
                required
                value={v[k]}
                onChange={(e) => put({ [k]: e.target.value })}
              />
            </Field>
          ))}
        </div>
        <Aht v={v} put={put} />
        <h3>Смены и перерывы</h3>
        <div className="two">
          {Object.entries({
            min_shift_minutes: "Мин. смена с перерывом",
            max_shift_minutes: "Макс. смена с перерывом",
            min_break_minutes: "Мин. перерыв",
            max_break_minutes: "Макс. перерыв",
            min_work_before_break: "Мин. работа до перерыва",
            min_work_after_break: "Мин. работа после перерыва",
            max_weekly_work_minutes: "Лимит работы в неделю",
          }).map(([k, label]) => (
            <Field key={k} label={label + ", мин"}>
              <input
                type="number"
                min={k.startsWith("max_week") ? 30 : 0}
                max={k.startsWith("max_week") ? 10080 : 1440}
                required={!k.startsWith("max_week")}
                step={30}
                placeholder="Без ограничения"
                value={v[k] ?? ""}
                onChange={(e) => put({ [k]: e.target.value })}
              />
            </Field>
          ))}
        </div>
        <Tick
          value={v.allow_shift_movement}
          set={(allow_shift_movement) => put({ allow_shift_movement })}
        >
          Перемещать смену в пределах доступности
        </Tick>
        <Tick
          value={v.allow_break_movement}
          set={(allow_break_movement) => put({ allow_break_movement })}
        >
          Перемещать перерыв внутри смены
        </Tick>
        <Notice />
        <button disabled={busy} className="btn primary">
          <Save />
          Сохранить правила
        </button>
      </form>
    </>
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
  const [calc, setCalc] = useState<number[]>([]);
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
  return (
    <>
      <div className="flex justify-between gap-3 flex-wrap items-center">
        <Period single />
        <DepartmentFilter all={false} />
      </div>
      <form
        className="panel settings"
        onSubmit={(e) => {
          e.preventDefault();
          send("workload", payload);
        }}
      >
        <h2>Потребность в сотрудниках</h2>
        <div className="switch">
          <button
            type="button"
            className={!forecast ? "picked" : ""}
            onClick={() => put({ mode: "MANUAL" })}
          >
            Вручную
          </button>
          <button
            type="button"
            className={forecast ? "picked" : ""}
            onClick={() => put({ mode: "FORECAST" })}
          >
            Прогноз звонков
          </button>
        </div>
        {forecast ? (
          <>
            <Aht v={v} put={put} />
            <p className="muted">
              Длительность обработки и загрузка применяются ко всем прогнозам
              отдела.
            </p>
            <table className="list inputs">
              <thead>
                <tr>
                  <th>Интервал</th>
                  <th>Звонки</th>
                  <th>Операторы</th>
                </tr>
              </thead>
              <tbody>
                {times.map((t, i) => (
                  <tr key={t}>
                    <td>
                      {t}–{time(Math.min(mins(t) + 60, mins(r.operating_end)))}
                    </td>
                    <td>
                      <input
                        aria-label={"Звонки " + t}
                        type="number"
                        min="0"
                        max="100000"
                        required
                        value={v.calls[i]}
                        onChange={(e) =>
                          put({
                            calls: v.calls.map((x, j) =>
                              i === j ? e.target.value : x,
                            ),
                          })
                        }
                      />
                    </td>
                    <td>{v.calls[i] === "" ? "—" : (calc[i] ?? "…")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="note">
              Всего звонков{" "}
              <b>{fmt(v.calls.reduce((a, b) => a + Number(b), 0))}</b> · Пиковая
              потребность <b>{Math.max(0, ...calc)} чел.</b>
            </div>
          </>
        ) : (
          <>
            <Field
              label={
                "Операторов на линии с " +
                r.operating_start +
                " до " +
                r.operating_end
              }
            >
              <input
                type="number"
                required
                min={0}
                max={100000}
                placeholder="Не задано"
                value={v.manual}
                onChange={(e) => put({ manual: e.target.value })}
              />
            </Field>
            <p className="note">
              Одно значение действует каждые 30 минут в течение рабочего дня.
              При сохранении оно заменит предыдущую потребность отдела на
              выбранную дату.
            </p>
          </>
        )}
        <Notice />
        <div className="actions">
          <button disabled={busy} className="btn primary">
            <Save />
            Сохранить
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => go("coverage", dep)}
          >
            Покрытие
            <ArrowRight />
          </button>
        </div>
      </form>
    </>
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
    : Object.entries(r.daily).map(([d, v]: any) => ({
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
  return (
    <>
      <Period />
      <div className="flex justify-between items-center flex-wrap gap-3">
        <DepartmentFilter />
        <button className="btn primary" onClick={() => open("plan")}>
          <Sparkles />
          Автопланирование
        </button>
      </div>
      <div className="stats metrics">
        {cards.map(([Icon, k, v, c]: any) => (
          <div className="stat panel" key={k}>
            <span className={"statIcon " + c}>
              <Icon />
            </span>
            <span>
              <small>{k}</small>
              <strong>{v}</strong>
            </span>
          </div>
        ))}
      </div>
      {r.missing > 0 && (
        <div className="warn">
          Для части интервалов нет потребности. Процент рассчитан по известным
          значениям.{" "}
          <button className="link" onClick={() => go("workload")}>
            Заполнить нагрузку
          </button>
        </div>
      )}
      <div className="panel graph">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2>{day ? "Операторы на линии" : "Покрытие по дням"}</h2>
          <div className="keys">
            <span>{day ? "На линии" : "Покрытие, %"}</span>
            {day && <span>Потребность</span>}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={250}>
          <ComposedChart
            data={points}
            margin={{ top: 15, right: 16, left: -23, bottom: 0 }}
            onClick={(s) => select(points[Number(s.activeTooltipIndex)])}
          >
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#7760ed" stopOpacity=".3" />
                <stop offset="100%" stopColor="#7760ed" stopOpacity=".03" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="4 4" />
            <XAxis
              dataKey="t"
              axisLine={false}
              tickLine={false}
              tickMargin={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              domain={day ? [0, "auto"] : [0, 100]}
            />
            <Tooltip />
            {day ? (
              <Area
                type="stepAfter"
                dataKey="online"
                name="На линии"
                stroke="#7054eb"
                strokeWidth={2.5}
                fill="url(#fill)"
              />
            ) : (
              <Bar
                radius={[6, 6, 0, 0]}
                maxBarSize={60}
                dataKey="percent"
                name="Покрытие, %"
                fill="#826aee"
              />
            )}
            {day && (
              <Line
                dataKey="need"
                name="Потребность"
                stroke="#f59d43"
                type="stepAfter"
                strokeDasharray="5 4"
                strokeWidth={2}
                dot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="panel scroll">
        <table className="list clickable">
          <thead>
            <tr>
              {(day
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
              ).map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {points.map((x) => (
              <tr key={x.t} onClick={() => select(x)}>
                {day ? (
                  <>
                    <td>
                      {x.t}–{time(mins(x.t) + 30)}
                      {x.partial ? " *" : ""}
                    </td>
                    <td>{fmt(x.need)}</td>
                    <td>{x.online}</td>
                    <td>
                      {x.need == null || x.partial ? "—" : x.online - x.need}
                    </td>
                    <td className={x.deficit ? "red" : ""}>{fmt(x.deficit)}</td>
                    <td>{fmt(x.surplus)}</td>
                  </>
                ) : (
                  <>
                    <td>
                      {pretty(x.day, false)}
                      {x.missing ? " *" : ""}
                    </td>
                    <td>{percent(x.percent)}</td>
                    <td className={x.peak ? "red" : ""}>
                      {x.known ? x.peak : "—"}
                    </td>
                    <td>{x.known ? fmt(x.hours) : "—"}</td>
                    <td>{x.known ? fmt(x.excess) : "—"}</td>
                  </>
                )}
                <td>
                  <button aria-label="Подробнее">
                    <ChevronRight size={17} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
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
  return (
    <Modal title={pretty(date, false) + " · " + t + "–" + time(mins(t) + 30)}>
      <div className="body">
        {rows.map((x) => (
          <div key={x.department_id} className="valueRow">
            <b>{deps[x.department_id].name}</b>
            <span>
              На линии {x.scheduled_employees} из {x.required_employees ?? "—"}
            </span>
            <b className={x.deficit ? "red" : "good"}>
              {x.deficit
                ? "−" + x.deficit
                : x.surplus
                  ? "+" + x.surplus
                  : x.deficit == null
                    ? "—"
                    : "0"}
            </b>
          </div>
        ))}
        {Object.entries(groups).map(([k, label]) => {
          let list = people.filter((e) => {
            const s = sh[e.id + "/" + date];
            return (
              (e.is_active || s) &&
              (!dep || (s?.department_id ?? e.department_id) === dep) &&
              line(s, t) === k
            );
          });
          return (
            <details key={k} className="groupList" open={k === "online"}>
              <summary>
                {label} ({list.length})
              </summary>
              {list.map((e) => (
                <div key={e.id} className="valueRow">
                  <Person e={e} />
                  <button
                    className="link"
                    onClick={() => open("shift", { e, d: date })}
                  >
                    Смена
                    <ChevronRight />
                  </button>
                </div>
              ))}
            </details>
          );
        })}
      </div>
    </Modal>
  );
}
