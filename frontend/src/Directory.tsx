import { useState } from "react";
import {
  PenLine,
  ArrowRight,
  ArrowUpDown,
  CalendarDays,
  UserRoundCheck,
  UsersRound,
  Clock3,
} from "lucide-react";
import {
  useApp,
  Field,
  Tick,
  Modal,
  Footer,
  Avatar,
  DepartmentFilter,
  Select,
  SearchBox,
  Person,
  Block,
  week,
  days,
  pretty,
  fmt,
  hours,
  mins,
  useFields,
  percent,
} from "./lib";
export function Directory() {
  const {
    page,
    people,
    deps,
    templates,
    data,
    dep,
    filter,
    setFilter,
    go,
    open,
  } = useApp();
  const [active, setActive] = useState("0"),
    [reverse, setRev] = useState(false);
  const staff = page === "employees",
    departments = page === "departments";
  let rows = (
    staff ? people : departments ? data.department : data.shift_template
  ).filter(
    (e) =>
      (!staff || !dep || e.department_id === dep) &&
      (!staff ||
        e.full_name.toLowerCase().includes(filter.toLowerCase().trim())) &&
      (active === "0" || !!e.is_active === (active === "1")),
  );
  if (reverse) rows.reverse();
  return (
    <div className="panel">
      <div className="filters">
        {staff && (
          <>
            <SearchBox value={filter} set={setFilter} />
            <DepartmentFilter />
          </>
        )}
        <Select
          list={{ 0: "Все статусы", 1: "Активные", 2: "Неактивные" }}
          label="Статус"
          value={active}
          onChange={setActive}
        />
        <span className="push muted">Всего {rows.length}</span>
      </div>
      <div className="scroll">
        <table className="list">
          <thead>
            <tr>
              {staff ? (
                <>
                  <th>
                    <button onClick={() => setRev(!reverse)}>
                      Сотрудник <ArrowUpDown size={15} />
                    </button>
                  </th>
                  <th>Отдел</th>
                  <th>Смена</th>
                  <th>Норма в неделю</th>
                  <th>Ставка, ₽/ч</th>
                </>
              ) : departments ? (
                <>
                  <th>Отдел</th>
                  <th>Сотрудники</th>
                  <th>Часы работы</th>
                </>
              ) : (
                <>
                  <th>Шаблон</th>
                  <th>Время</th>
                  <th>Перерыв</th>
                  <th>Работа</th>
                  <th>Автопланирование</th>
                </>
              )}
              <th>Статус</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              let t = staff ? templates[e.shift_template_id] : e;
              return (
                <tr key={e.id}>
                  {staff ? (
                    <>
                      <td>
                        <Person e={e} sub={false} />
                      </td>
                      <td>{deps[e.department_id].name}</td>
                      <td>
                        {t.shift_start}–{t.shift_end}
                      </td>
                      <td>
                        {e.weekly_hours_norm
                          ? fmt(e.weekly_hours_norm) + " ч"
                          : "—"}
                      </td>
                      <td>{fmt(e.hourly_rate)}</td>
                    </>
                  ) : departments ? (
                    <>
                      <td>
                        <b>{e.name}</b>
                        <small>{e.description}</small>
                      </td>
                      <td>
                        <button
                          className="link"
                          onClick={() => go("employees", e.id)}
                        >
                          <UsersRound />
                          {
                            people.filter(
                              (x) => x.is_active && x.department_id === e.id,
                            ).length
                          }{" "}
                          активных
                        </button>
                      </td>
                      <td>
                        {
                          data.planning_rules.find(
                            (r) => r.department_id === e.id,
                          ).operating_start
                        }
                        –
                        {
                          data.planning_rules.find(
                            (r) => r.department_id === e.id,
                          ).operating_end
                        }
                      </td>
                    </>
                  ) : (
                    <>
                      <td>
                        <b>{e.name}</b>
                      </td>
                      <td>
                        {t.shift_start}–{t.shift_end}
                      </td>
                      <td>
                        {t.break_start
                          ? t.break_start + "–" + t.break_end
                          : "—"}
                      </td>
                      <td>{fmt(hours(e))} ч</td>
                      <td>
                        {e.auto_planning_enabled ? "Разрешено" : "Отключено"}
                      </td>
                    </>
                  )}
                  <td>
                    <span className={"badge " + (e.is_active ? "yes" : "")}>
                      {e.is_active ? "Активен" : "Неактивен"}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center justify-end gap-3">
                      {departments && (
                        <button
                          className="link"
                          onClick={() => go("schedule", e.id)}
                        >
                          График
                          <ArrowRight />
                        </button>
                      )}
                      <button
                        className="mini"
                        onClick={() => open(page, { e })}
                        aria-label="Редактировать"
                      >
                        <PenLine size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && <div className="empty">Нет записей</div>}
    </div>
  );
}
export function TimeFields({ v, put }: any) {
  return (
    <>
      <div className="two">
        {["shift_start", "shift_end", "break_start", "break_end"].map(
          (k, i) => (
            <Field
              key={k}
              label={
                [
                  "Начало смены",
                  "Окончание смены",
                  "Начало перерыва",
                  "Конец перерыва",
                ][i]
              }
            >
              <input
                type="time"
                required={i < 2}
                step={1800}
                value={v[k] || ""}
                onChange={(e) => put({ [k]: e.target.value || null })}
              />
            </Field>
          ),
        )}
      </div>
      <div className="note flex justify-between">
        <span>
          Работа <b>{fmt(hours(v))} ч</b>
        </span>
        <span>
          Перерыв <b>{mins(v.break_end) - mins(v.break_start)} мин</b>
        </span>
      </div>
    </>
  );
}
export function RecordModal() {
  const {
    data,
    popup: { kind, e },
    templates,
    deps,
    sh,
    ds,
    date,
    dep,
    go,
    open,
    send,
    end,
    start,
  } = useApp();
  const staff = kind === "employees",
    dept = kind === "departments";
  const t = templates[e?.shift_template_id],
    w = week(date);
  const departments = data.department.filter(
    (d) => d.is_active || d.id === e?.department_id,
  );
  const options = data.shift_template.filter(
    (x) => x.is_active || x.id === e?.shift_template_id,
  );
  const [v, put] = useFields(
    e || {
      is_active: true,
      department_id:
        departments.find((d) => d.id === dep)?.id || departments[0]?.id,
      shift_template_id: options[0]?.id,
      ...(!staff && !dept
        ? {
            shift_start: "09:00",
            shift_end: "18:00",
            break_start: "13:00",
            break_end: "14:00",
            auto_planning_enabled: true,
          }
        : {}),
    },
  );
  if (kind === "summary")
    return (
      <Modal title="Итоги за период">
        <div className="body">
          <h3>
            {pretty(start)} – {pretty(end)}
          </h3>
          {Object.entries({
            WORK: "Рабочие смены",
            DAY_OFF: "Выходные",
            SICK_LEAVE: "Дни на больничном",
            VACATION: "Дни отпуска",
            NOT_SCHEDULED: "Доступен без смены",
          }).map(([k, n]) => (
            <div key={k} className="valueRow">
              {n}
              <b>{data.report.counts[k] || 0}</b>
            </div>
          ))}
          <div className="valueRow">
            Часы без перерывов
            <b>{fmt((data.report.counts.minutes || 0) / 60)}</b>
          </div>
          <button className="btn primary" onClick={() => go("coverage")}>
            Открыть покрытие
          </button>
        </div>
      </Modal>
    );
  if (kind === "person")
    return (
      <Modal wide title="Карточка сотрудника">
        <div className="body">
          <div className="identity">
            <Avatar e={e} />
            <div>
              <h3>{e.full_name}</h3>
              <p>
                {deps[e.department_id].name} ·{" "}
                {e.is_active ? "Активен" : "Неактивен"}
              </p>
            </div>
            <button
              className="btn push"
              onClick={() => open("employees", { e })}
            >
              <PenLine />
              Изменить
            </button>
          </div>
          <div className="two note">
            {[
              ["Смена", t.shift_start + "–" + t.shift_end],
              [
                "Перерыв",
                t.break_start ? t.break_start + "–" + t.break_end : "—",
              ],
              [
                "Норма в неделю",
                e.weekly_hours_norm ? fmt(e.weekly_hours_norm) + " ч" : "—",
              ],
              [
                "Ставка",
                e.hourly_rate == null ? "—" : fmt(e.hourly_rate) + " ₽/ч",
              ],
            ].map(([a, b]) => (
              <div key={a}>
                {a}
                <strong className="value">{b}</strong>
              </div>
            ))}
          </div>
          <h3>
            {pretty(w[0], false)} – {pretty(w[6])}
          </h3>
          <div className="miniWeek">
            {w.map((d, i) => (
              <button key={d} onClick={() => open("shift", { e, d })}>
                {days[i]} {Number(d.slice(8))}
                <Block small s={sh[e.id + "/" + d]} />
              </button>
            ))}
          </div>
          <p>
            Запланировано за неделю{" "}
            <b>{fmt(w.reduce((n, d) => n + hours(sh[e.id + "/" + d]), 0))} ч</b>
          </p>
          <div className="actions">
            <button
              className="btn"
              onClick={() => open("available", { e, d: date })}
            >
              <UserRoundCheck />
              Доступность
            </button>
            <button
              className="btn primary"
              onClick={() => go("schedule", e.department_id, e.id)}
            >
              <CalendarDays />
              Личный график
            </button>
          </div>
        </div>
      </Modal>
    );
  const key = staff ? "full_name" : "name";
  return (
    <Modal
      title={
        e
          ? "Редактирование" +
            (staff ? " сотрудника" : dept ? " отдела" : " шаблона")
          : staff
            ? "Новый сотрудник"
            : dept
              ? "Новый отдел"
              : "Новый шаблон"
      }
    >
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          send(
            (kind === "templates" ? "shift-templates" : kind) +
              (e ? "/" + e.id : ""),
            v,
            e ? "PATCH" : "POST",
          );
        }}
      >
        <Field label={staff ? "ФИО" : "Название"}>
          <input
            required
            maxLength={255}
            value={v[key] || ""}
            onChange={(x) => put({ [key]: x.target.value })}
          />
        </Field>
        {staff ? (
          <>
            <Field label="Отдел">
              <Select
                list={departments}
                value={v.department_id}
                onChange={(department_id) => put({ department_id })}
              />
            </Field>
            <Field label="Шаблон смены">
              <Select
                list={options}
                value={v.shift_template_id}
                onChange={(shift_template_id) => put({ shift_template_id })}
              />
            </Field>
            {!options.length && (
              <button
                type="button"
                className="link"
                onClick={() => open("templates")}
              >
                Сначала создайте шаблон
              </button>
            )}
            <div className="two">
              {["hourly_rate", "weekly_hours_norm"].map((k, i) => (
                <Field
                  key={k}
                  label={i ? "Норма часов в неделю" : "Ставка, ₽/ч"}
                >
                  <input
                    type="number"
                    step=".01"
                    min={i ? 0.01 : 0}
                    max={i ? 168 : undefined}
                    value={v[k] ?? ""}
                    onChange={(x) =>
                      put({
                        [k]: x.target.value === "" ? null : +x.target.value,
                      })
                    }
                  />
                </Field>
              ))}
            </div>
          </>
        ) : dept ? (
          <Field label="Описание">
            <textarea
              value={v.description || ""}
              onChange={(x) => put({ description: x.target.value })}
            />
          </Field>
        ) : (
          <>
            <TimeFields v={v} put={put} />
            <Tick
              value={v.auto_planning_enabled}
              set={(auto_planning_enabled) => put({ auto_planning_enabled })}
            >
              Использовать в автопланировании
            </Tick>
          </>
        )}
        <Tick value={v.is_active} set={(is_active) => put({ is_active })}>
          Активен
        </Tick>
        {staff &&
          e &&
          (!v.is_active || e.department_id !== v.department_id) && (
            <div className="warn">
              Рабочие смены с сегодняшнего дня будут отменены. История
              сохранится.
            </div>
          )}
        <Footer
          disabled={staff && (!v.department_id || !v.shift_template_id)}
        />
      </form>
    </Modal>
  );
}
