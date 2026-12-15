import { useState, useRef } from "react";
import {
  LockKeyhole,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Download,
  Sparkles,
  UserRoundCheck,
  ArrowRight,
} from "lucide-react";
import {
  useApp,
  api,
  available,
  kinds,
  Field,
  Dates,
  Tick,
  Modal,
  Footer,
  Avatar,
  Select,
  pretty,
  fmt,
  hours,
  mins,
  useFields,
  percent,
  toggle,
  dayNames,
  dow,
  fullname,
  Row,
} from "./lib";
import { TimeFields } from "./Directory";
export function ScheduleModal() {
  const {
    data,
    popup: { kind, e, d, chosen },
    open,
    send,
    people,
    sh,
    av,
    templates,
    start,
    end,
    dep,
    emps,
    deps,
  } = useApp();
  const s = sh[e?.id + "/" + d],
    a = av[e?.id + "/" + d],
    t = templates[e?.shift_template_id];
  const many = kind === "bulk",
    availability = kind === "available";
  const groups = data.department.filter((x) => x.is_active);
  const group = dep || emps[chosen?.[0]]?.department_id || groups[0]?.id;
  const ts = data.shift_template.filter((x) => x.is_active);
  const initial = availability
    ? {
        employee_id: e.id,
        date_from: d,
        date_to: d,
        status: a?.status || "AVAILABLE",
        available_from: a?.available_from || t.shift_start,
        available_to: a?.available_to || t.shift_end,
        comment: a?.comment || "",
      }
    : many
      ? {
          department_id: group,
          employees: chosen.filter((i) => emps[i].department_id === group),
          date_from: start,
          date_to: end,
          status: "WORK",
          shift_template_id: ts[0]?.id,
        }
      : {
          employee_id: e.id,
          date: d,
          status: s?.status || "UNKNOWN",
          is_fixed: s?.is_fixed || false,
          actual_hours: s?.actual_hours ?? null,
          ...Object.fromEntries(
            ["shift_start", "shift_end", "break_start", "break_end"].map(
              (k) => [k, (s?.status === "WORK" ? s : t)[k]],
            ),
          ),
        };
  const [v, put] = useFields(initial);
  const pool = people.filter(
    (x) => x.department_id === v.department_id && x.is_active,
  );
  const work = v.status === "WORK";
  const url = availability
    ? "availability"
    : many
      ? "schedule/bulk"
      : "schedule";
  const canSet = !a || a.status === "UNKNOWN";
  function submit(evt) {
    evt.preventDefault();
    let body = { ...v };
    if (!work && !availability && !many)
      body = {
        ...body,
        shift_start: null,
        shift_end: null,
        break_start: null,
        break_end: null,
        is_fixed: false,
      };
    send(url, body, many ? "POST" : "PUT");
  }
  const affected = availability
    ? data.work_schedule.filter(
        (r) =>
          r.employee_id === e.id &&
          r.date >= v.date_from &&
          r.date <= v.date_to &&
          r.status === "WORK" &&
          (v.status !== "AVAILABLE" ||
            r.shift_start < v.available_from ||
            r.shift_end > v.available_to),
      )
    : [];
  return (
    <Modal
      title={
        availability
          ? "Доступность сотрудника"
          : many
            ? "Массовое изменение"
            : "Редактирование смены"
      }
    >
      <form onSubmit={submit}>
        {!many && (
          <div className="identity">
            <Avatar e={e} />
            <div>
              <h3>{e.full_name}</h3>
              <p>
                {availability
                  ? deps[e.department_id].name
                  : pretty(d) + ", " + dayNames[dow(d)]}
              </p>
            </div>
          </div>
        )}
        {many && (
          <>
            <Field label="Отдел">
              <Select
                list={groups}
                value={v.department_id}
                onChange={(department_id) =>
                  put({ department_id, employees: [] })
                }
              />
            </Field>
            {chosen.some((i) => emps[i].department_id !== v.department_id) && (
              <p className="warn">
                За один раз можно изменить график одного отдела. Отмечены только
                сотрудники выбранного отдела.
              </p>
            )}
            <div className="pool">
              <Tick
                value={pool.length && v.employees.length === pool.length}
                set={(x) => put({ employees: x ? pool.map((e) => e.id) : [] })}
              >
                Выбрать всех ({v.employees.length} из {pool.length})
              </Tick>
              {pool.map((e) => (
                <Tick
                  key={e.id}
                  value={v.employees.includes(e.id)}
                  set={() => put({ employees: toggle(v.employees, e.id) })}
                >
                  {e.full_name}
                </Tick>
              ))}
            </div>
          </>
        )}
        {(many || availability) && <Dates v={v} put={put} />}
        <Field label={availability ? "Доступность" : "Статус дня"}>
          <Select
            list={availability ? available : kinds}
            value={v.status}
            onChange={(status) => put({ status })}
          />
        </Field>
        {availability ? (
          <>
            {v.status === "AVAILABLE" && (
              <div className="two">
                {["available_from", "available_to"].map((k, i) => (
                  <Field key={k} label={i ? "Доступен до" : "Доступен с"}>
                    <input
                      type="time"
                      required
                      step={1800}
                      value={v[k]}
                      onChange={(x) => put({ [k]: x.target.value })}
                    />
                  </Field>
                ))}
              </div>
            )}
            <Field label="Комментарий">
              <textarea
                value={v.comment}
                onChange={(x) => put({ comment: x.target.value })}
              />
            </Field>
            {!!affected.length && (
              <div className="warn">
                Будут отменены смены ({affected.length}), включая
                зафиксированные при установке отсутствия.
              </div>
            )}
          </>
        ) : many ? (
          <>
            {work && (
              <>
                <Field label="Шаблон смены">
                  <Select
                    list={ts}
                    value={v.shift_template_id}
                    onChange={(shift_template_id) => put({ shift_template_id })}
                  />
                </Field>
                <Tick
                  value={v.set_available}
                  set={(set_available) => put({ set_available })}
                >
                  Установить доступность по шаблону там, где она неизвестна
                </Tick>
              </>
            )}
            <p className="muted">
              Если хотя бы одна запись нарушает правила, весь график останется
              без изменений.
            </p>
          </>
        ) : (
          <>
            {work && (
              <>
                <TimeFields v={v} put={put} />
                {canSet && (
                  <Tick
                    value={v.set_available}
                    set={(set_available) => put({ set_available })}
                  >
                    Подтвердить доступность на время смены
                  </Tick>
                )}
                <Tick value={v.is_fixed} set={(is_fixed) => put({ is_fixed })}>
                  <LockKeyhole size={15} /> Зафиксировать смену
                </Tick>
              </>
            )}
            <Field label="Фактически отработано, ч">
              <input
                type="number"
                step=".01"
                min="0"
                max="24"
                placeholder="Нет данных"
                value={v.actual_hours ?? ""}
                onChange={(x) =>
                  put({
                    actual_hours:
                      x.target.value === "" ? null : +x.target.value,
                  })
                }
              />
            </Field>
            <button
              type="button"
              className="link"
              onClick={() => open("available", { e, d })}
            >
              <UserRoundCheck />
              Доступность ·{" "}
              {a?.status === "AVAILABLE"
                ? a.available_from + "–" + a.available_to
                : available[a?.status || "UNKNOWN"]}
              <ArrowRight />
            </button>
          </>
        )}
        <Footer disabled={many && !v.employees.length} />
      </form>
    </Modal>
  );
}
export function Help() {
  const { data } = useApp();
  return (
    <Modal title="Справка">
      <div className="body help">
        <h3>Как работать с графиком</h3>
        <p>
          Выберите ячейку, чтобы изменить смену, перерыв или статус. Нажмите на
          имя сотрудника, чтобы задать доступность на период. Замок защищает
          смену от автоматических изменений.
        </p>
        <p>
          Для нового графика заполните потребность в разделе «Нагрузка» и
          укажите доступность сотрудников. В разделе «Покрытие» нажмите на
          интервал, чтобы посмотреть состав команды.
        </p>
        <p>
          При импорте рабочая смена задаёт границы доступности. Потребность
          действует в течение рабочего дня отдела. Пустые даты остаются без
          данных.
        </p>
        {data.example && (
          <a href="/api/example" className="link">
            <Download />
            Скачать пример Excel
          </a>
        )}
        <a href="/api/source" className="link">
          <Download />
          Скачать исходный код приложения
        </a>
      </div>
    </Modal>
  );
}
export function Transfer() {
  const {
    data,
    popup: { kind },
    send,
    busy,
    err,
    dep,
    people,
    go,
    page,
    start,
    end,
    setDate,
    setMode,
    close,
    only,
    open,
    setErr,
  } = useApp();
  const plan = kind === "plan",
    imp = kind === "import";
  const [file, setFile] = useState<File | null>(null),
    [result, setResult] = useState<Row | null>(null);
  const [v, put] = useFields({
    date_from: start,
    date_to: end,
    dep,
    employee: only,
    format: "csv",
    what: page === "coverage" ? "coverage" : "schedule",
    departments: data.department
      .filter((x) => x.is_active && (!dep || x.id === dep))
      .map((x) => x.id),
    simulation: false,
  });
  function upload(f: File, apply = false) {
    if (!f || busy) return;
    const body = new FormData();
    body.append("file", f);
    setFile(f);
    if (!apply) setResult(null);
    send(
      "import/" + (apply ? "apply" : "validate"),
      body,
      "POST",
      apply ? "Файл импортирован" : "",
      (r) => {
        if (!apply) setResult(r);
        else {
          setDate(
            r.start <= data.today && data.today <= r.end ? data.today : r.start,
          );
          setMode("week");
          go("schedule", 0);
        }
      },
      apply,
    );
  }
  function submit(e) {
    e.preventDefault();
    if (imp && file) upload(file, true);
    else if (plan) send("planning/run", v, "POST", "", setResult);
    else
      send(
        "export/" +
          v.what +
          "?start=" +
          v.date_from +
          "&end=" +
          v.date_to +
          "&dep=" +
          v.dep +
          "&employee=" +
          v.employee +
          "&format=" +
          v.format,
        undefined,
        "GET",
        "Выгрузка готова",
        (blob) => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download =
            v.what + "-" + v.date_from + "-" + v.date_to + "." + v.format;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          close();
        },
        false,
      );
  }
  const historical = v.date_from < data.today;
  if (plan && result)
    return (
      <Modal title="Планирование завершено">
        <div className="body">
          <h3>
            {pretty(v.date_from)} – {pretty(v.date_to)}
          </h3>
          <div className="valueRow">
            Изменено смен<b>{result.changed}</b>
          </div>
          <div className="valueRow">
            Покрытие<b>{percent(result.percent)}</b>
          </div>
          <div className="valueRow">
            Дефицит<b>{fmt(result.hours)} чел.·ч</b>
          </div>
          {!!result.skipped && (
            <p className="warn">
              Пропущено дней по отделам без полной потребности —{" "}
              {result.skipped}.
            </p>
          )}
          {result.approx && (
            <p>
              Сохранён лучший найденный вариант за отведённое время.
              Оптимальность не доказана.
            </p>
          )}
          {!result.changed && (
            <p className="note">
              Существующие смены сохранены. Для большего выбора вариантов
              проверьте доступность сотрудников и правила отдела.
            </p>
          )}
          <button
            className="btn primary"
            onClick={() => {
              setDate(v.date_from);
              setMode("day");
              go("coverage", v.departments.length === 1 ? v.departments[0] : 0);
            }}
          >
            Показать покрытие
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal
      title={
        imp ? "Импорт из Excel" : plan ? "Автопланирование" : "Экспорт данных"
      }
    >
      <form onSubmit={submit}>
        {imp ? (
          <>
            <label
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                upload(e.dataTransfer.files[0]);
              }}
            >
              <input
                type="file"
                accept=".xlsx"
                disabled={busy}
                onChange={(e) => {
                  upload(e.target.files![0]);
                  e.target.value = "";
                }}
              />
              {file ? <FileSpreadsheet /> : <Upload />}
              <b>
                {file?.name || "Перетащите файл или выберите на устройстве"}
              </b>
              <small>
                {file ? "Выбрать другой файл" : "Excel (.xlsx) до 12 МБ"}
              </small>
            </label>
            {!result && data.example && (
              <a href="/api/example" className="link">
                <Download />
                Скачать пример Excel
              </a>
            )}
            {busy && !result && <p>Проверяем листы и строки…</p>}
            {result && (
              <>
                <h3 className={result.errorCount ? "red" : "good"}>
                  {result.errorCount
                    ? "Ошибок в файле — " + result.errorCount
                    : "Проверка пройдена"}
                </h3>
                <div className="counts">
                  {Object.entries(result.counts).map(([k, n]: any) => (
                    <span key={k}>
                      {k}
                      <b>{fmt(n)}</b>
                    </span>
                  ))}
                </div>
                {result.errorCount > 0 ? (
                  <div className="error scrollErrors">
                    {result.errors.map((x, i) => (
                      <div key={i}>{x}</div>
                    ))}
                  </div>
                ) : (
                  <p>
                    Будет обновлено записей — {fmt(result.updates)}. Остальные
                    строки файла добавятся в базу. Данные вне файла сохранятся.
                  </p>
                )}
                {result.warnings.length > 0 && (
                  <div className="warn scrollErrors">
                    <b>Предупреждения ({result.warnings.length})</b>
                    {Array.from(
                      new Set<string>(
                        result.warnings.map((x) => x.split(" · ").at(-1)),
                      ),
                    ).map((reason) => {
                      let items = result.warnings.filter((x) =>
                        x.endsWith(reason),
                      );
                      return (
                        <details key={reason}>
                          <summary>
                            {reason} ({items.length})
                          </summary>
                          {items[0].split(" · ")[0]} · строки{" "}
                          {items
                            .map((x) => x.match(/строка (\d+)/)?.[1])
                            .join(", ")}
                        </details>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <>
            {!plan && (
              <Field label="Содержание">
                <Select
                  list={{
                    schedule: "График смен",
                    coverage: "Покрытие нагрузки",
                  }}
                  value={v.what}
                  onChange={(what) => put({ what })}
                />
              </Field>
            )}
            <Dates v={v} put={put} />
            {plan ? (
              <>
                <h3>Отделы</h3>
                {data.department
                  .filter((x) => x.is_active)
                  .map((x) => (
                    <Tick
                      key={x.id}
                      value={v.departments.includes(x.id)}
                      set={() =>
                        put({ departments: toggle(v.departments, x.id) })
                      }
                    >
                      {x.name}
                    </Tick>
                  ))}
                <div className="note">
                  Смены и перерывы будут перераспределены в пределах
                  доступности. Зафиксированные смены и дни без полной
                  потребности сохранятся.
                </div>
                {historical && (
                  <div className="warn">
                    <Tick
                      value={v.simulation}
                      set={(simulation) => put({ simulation })}
                    >
                      Включить моделирование и разрешить изменение графика за
                      прошлые даты
                    </Tick>
                  </div>
                )}
              </>
            ) : (
              <>
                <Field label="Отдел">
                  <Select
                    list={data.department}
                    value={v.dep}
                    empty="Все отделы"
                    onChange={(dep) => put({ dep, employee: 0 })}
                  />
                </Field>
                {v.what === "schedule" && (
                  <Field label="Сотрудник">
                    <Select
                      list={people.filter(
                        (e) => !v.dep || e.department_id === v.dep,
                      )}
                      empty="Все сотрудники"
                      value={v.employee}
                      onChange={(employee) => put({ employee })}
                    />
                  </Field>
                )}
                <Field label="Формат файла">
                  <Select
                    list={{ csv: "CSV для Excel", json: "JSON" }}
                    value={v.format}
                    onChange={(format) => put({ format })}
                  />
                </Field>
              </>
            )}
          </>
        )}
        <Footer
          submit={
            imp
              ? "Подтвердить импорт"
              : plan
                ? "Сформировать график"
                : "Скачать файл"
          }
          disabled={
            imp
              ? !result || result.errorCount > 0
              : plan
                ? !v.departments.length || (historical && !v.simulation)
                : false
          }
        />
      </form>
    </Modal>
  );
}
