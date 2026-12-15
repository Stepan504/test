import { h, fragment } from "./dom.js";
import { useState } from "./dom.js";
import {
  LockKeyhole,
  Upload,
  FileSpreadsheet,
  Download,
  UserRoundCheck,
  ArrowRight,
} from "./icons.js";
import {
  useApp,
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
  useFields,
  percent,
  toggle,
  dayNames,
  dow,
} from "./lib.js";
import { TimeFields } from "./Directory.js";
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
  return h(
    Modal,
    {
      title: availability
        ? "Доступность сотрудника"
        : many
          ? "Массовое изменение"
          : "Редактирование смены",
    },
    h(
      "form",
      { onSubmit: submit },
      !many &&
        h(
          "div",
          { className: "identity" },
          h(Avatar, { e }),
          h(
            "div",
            null,
            h("h3", null, e.full_name),
            h(
              "p",
              null,
              availability
                ? deps[e.department_id].name
                : pretty(d) + ", " + dayNames[dow(d)],
            ),
          ),
        ),
      many &&
        h(
          fragment,
          null,
          h(
            Field,
            { label: "Отдел" },
            h(Select, {
              list: groups,
              value: v.department_id,
              onChange: (department_id) =>
                put({ department_id, employees: [] }),
            }),
          ),
          chosen.some((i) => emps[i].department_id !== v.department_id) &&
            h(
              "p",
              { className: "warn" },
              "За один раз можно изменить график одного отдела. Отмечены только сотрудники выбранного отдела.",
            ),
          h(
            "div",
            { className: "pool" },
            h(
              Tick,
              {
                value: pool.length && v.employees.length === pool.length,
                set: (x) =>
                  put({ employees: x ? pool.map((e2) => e2.id) : [] }),
              },
              "Выбрать всех (",
              v.employees.length,
              " из ",
              pool.length,
              ")",
            ),
            pool.map((e2) =>
              h(
                Tick,
                {
                  key: e2.id,
                  value: v.employees.includes(e2.id),
                  set: () => put({ employees: toggle(v.employees, e2.id) }),
                },
                e2.full_name,
              ),
            ),
          ),
        ),
      (many || availability) && h(Dates, { v, put }),
      h(
        Field,
        { label: availability ? "Доступность" : "Статус дня" },
        h(Select, {
          list: availability ? available : kinds,
          value: v.status,
          onChange: (status) => put({ status }),
        }),
      ),
      availability
        ? h(
            fragment,
            null,
            v.status === "AVAILABLE" &&
              h(
                "div",
                { className: "two" },
                ["available_from", "available_to"].map((k, i) =>
                  h(
                    Field,
                    { key: k, label: i ? "Доступен до" : "Доступен с" },
                    h("input", {
                      type: "time",
                      required: true,
                      step: 1800,
                      value: v[k],
                      onChange: (x) => put({ [k]: x.target.value }),
                    }),
                  ),
                ),
              ),
            h(
              Field,
              { label: "Комментарий" },
              h("textarea", {
                value: v.comment,
                onChange: (x) => put({ comment: x.target.value }),
              }),
            ),
            !!affected.length &&
              h(
                "div",
                { className: "warn" },
                "Будут отменены смены (",
                affected.length,
                "), включая зафиксированные при установке отсутствия.",
              ),
          )
        : many
          ? h(
              fragment,
              null,
              work &&
                h(
                  fragment,
                  null,
                  h(
                    Field,
                    { label: "Шаблон смены" },
                    h(Select, {
                      list: ts,
                      value: v.shift_template_id,
                      onChange: (shift_template_id) =>
                        put({ shift_template_id }),
                    }),
                  ),
                  h(
                    Tick,
                    {
                      value: v.set_available,
                      set: (set_available) => put({ set_available }),
                    },
                    "Установить доступность по шаблону там, где она неизвестна",
                  ),
                ),
              h(
                "p",
                { className: "muted" },
                "Если хотя бы одна запись нарушает правила, весь график останется без изменений.",
              ),
            )
          : h(
              fragment,
              null,
              work &&
                h(
                  fragment,
                  null,
                  h(TimeFields, { v, put }),
                  canSet &&
                    h(
                      Tick,
                      {
                        value: v.set_available,
                        set: (set_available) => put({ set_available }),
                      },
                      "Подтвердить доступность на время смены",
                    ),
                  h(
                    Tick,
                    { value: v.is_fixed, set: (is_fixed) => put({ is_fixed }) },
                    h(LockKeyhole, { size: 15 }),
                    " Зафиксировать смену",
                  ),
                ),
              h(
                Field,
                { label: "Фактически отработано, ч" },
                h("input", {
                  type: "number",
                  step: ".01",
                  min: "0",
                  max: "24",
                  placeholder: "Нет данных",
                  value: v.actual_hours ?? "",
                  onChange: (x) =>
                    put({
                      actual_hours:
                        x.target.value === "" ? null : +x.target.value,
                    }),
                }),
              ),
              h(
                "button",
                {
                  type: "button",
                  className: "link",
                  onClick: () => open("available", { e, d }),
                },
                h(UserRoundCheck, null),
                "Доступность ·",
                " ",
                a?.status === "AVAILABLE"
                  ? a.available_from + "–" + a.available_to
                  : available[a?.status || "UNKNOWN"],
                h(ArrowRight, null),
              ),
            ),
      h(Footer, { disabled: many && !v.employees.length }),
    ),
  );
}
export function Help() {
  const { data } = useApp();
  return h(
    Modal,
    { title: "Справка" },
    h(
      "div",
      { className: "body help" },
      h("h3", null, "Как работать с графиком"),
      h(
        "p",
        null,
        "Выберите ячейку, чтобы изменить смену, перерыв или статус. Нажмите на имя сотрудника, чтобы задать доступность на период. Замок защищает смену от автоматических изменений.",
      ),
      h(
        "p",
        null,
        "Для нового графика заполните потребность в разделе «Нагрузка» и укажите доступность сотрудников. В разделе «Покрытие» нажмите на интервал, чтобы посмотреть состав команды.",
      ),
      h(
        "p",
        null,
        "При импорте рабочая смена задаёт границы доступности. Потребность действует в течение рабочего дня отдела. Пустые даты остаются без данных.",
      ),
      data.example &&
        h(
          "a",
          { href: "/api/example", className: "link" },
          h(Download, null),
          "Скачать пример Excel",
        ),
      h(
        "a",
        { href: "/api/source", className: "link" },
        h(Download, null),
        "Скачать исходный код приложения",
      ),
    ),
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
  const [file, setFile] = useState(null),
    [result, setResult] = useState(null);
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
  function upload(f, apply = false) {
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
        void 0,
        "GET",
        "Выгрузка готова",
        (blob) => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download =
            v.what + "-" + v.date_from + "-" + v.date_to + "." + v.format;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
          close();
        },
        false,
      );
  }
  const historical = v.date_from < data.today;
  if (plan && result)
    return h(
      Modal,
      { title: "Планирование завершено" },
      h(
        "div",
        { className: "body" },
        h("h3", null, pretty(v.date_from), " – ", pretty(v.date_to)),
        h(
          "div",
          { className: "valueRow" },
          "Изменено смен",
          h("b", null, result.changed),
        ),
        h(
          "div",
          { className: "valueRow" },
          "Покрытие",
          h("b", null, percent(result.percent)),
        ),
        h(
          "div",
          { className: "valueRow" },
          "Дефицит",
          h("b", null, fmt(result.hours), " чел.·ч"),
        ),
        !!result.skipped &&
          h(
            "p",
            { className: "warn" },
            "Пропущено дней по отделам без полной потребности —",
            " ",
            result.skipped,
            ".",
          ),
        result.approx &&
          h(
            "p",
            null,
            "Сохранён лучший найденный вариант за отведённое время. Оптимальность не доказана.",
          ),
        !result.changed &&
          h(
            "p",
            { className: "note" },
            "Существующие смены сохранены. Для большего выбора вариантов проверьте доступность сотрудников и правила отдела.",
          ),
        h(
          "button",
          {
            className: "btn primary",
            onClick: () => {
              setDate(v.date_from);
              setMode("day");
              go("coverage", v.departments.length === 1 ? v.departments[0] : 0);
            },
          },
          "Показать покрытие",
        ),
      ),
    );
  return h(
    Modal,
    {
      title: imp
        ? "Импорт из Excel"
        : plan
          ? "Автопланирование"
          : "Экспорт данных",
    },
    h(
      "form",
      { onSubmit: submit },
      imp
        ? h(
            fragment,
            null,
            h(
              "label",
              {
                className: "drop",
                onDragOver: (e) => e.preventDefault(),
                onDrop: (e) => {
                  e.preventDefault();
                  upload(e.dataTransfer.files[0]);
                },
              },
              h("input", {
                type: "file",
                accept: ".xlsx",
                disabled: busy,
                onChange: (e) => {
                  upload(e.target.files[0]);
                  e.target.value = "";
                },
              }),
              file ? h(FileSpreadsheet, null) : h(Upload, null),
              h(
                "b",
                null,
                file?.name || "Перетащите файл или выберите на устройстве",
              ),
              h(
                "small",
                null,
                file ? "Выбрать другой файл" : "Excel (.xlsx) до 12 МБ",
              ),
            ),
            !result &&
              data.example &&
              h(
                "a",
                { href: "/api/example", className: "link" },
                h(Download, null),
                "Скачать пример Excel",
              ),
            busy && !result && h("p", null, "Проверяем листы и строки…"),
            result &&
              h(
                fragment,
                null,
                h(
                  "h3",
                  { className: result.errorCount ? "red" : "good" },
                  result.errorCount
                    ? "Ошибок в файле — " + result.errorCount
                    : "Проверка пройдена",
                ),
                h(
                  "div",
                  { className: "counts" },
                  Object.entries(result.counts).map(([k, n]) =>
                    h("span", { key: k }, k, h("b", null, fmt(n))),
                  ),
                ),
                result.errorCount > 0
                  ? h(
                      "div",
                      { className: "error scrollErrors" },
                      result.errors.map((x, i) => h("div", { key: i }, x)),
                    )
                  : h(
                      "p",
                      null,
                      "Будет обновлено записей — ",
                      fmt(result.updates),
                      ". Остальные строки файла добавятся в базу. Данные вне файла сохранятся.",
                    ),
                result.warnings.length > 0 &&
                  h(
                    "div",
                    { className: "warn scrollErrors" },
                    h(
                      "b",
                      null,
                      "Предупреждения (",
                      result.warnings.length,
                      ")",
                    ),
                    Array.from(
                      new Set(
                        result.warnings.map((x) => x.split(" · ").at(-1)),
                      ),
                    ).map((reason) => {
                      let items = result.warnings.filter((x) =>
                        x.endsWith(reason),
                      );
                      return h(
                        "details",
                        { key: reason },
                        h("summary", null, reason, " (", items.length, ")"),
                        items[0].split(" · ")[0],
                        " · строки",
                        " ",
                        items
                          .map((x) => x.match(/строка (\d+)/)?.[1])
                          .join(", "),
                      );
                    }),
                  ),
              ),
          )
        : h(
            fragment,
            null,
            !plan &&
              h(
                Field,
                { label: "Содержание" },
                h(Select, {
                  list: {
                    schedule: "График смен",
                    coverage: "Покрытие нагрузки",
                  },
                  value: v.what,
                  onChange: (what) => put({ what }),
                }),
              ),
            h(Dates, { v, put }),
            plan
              ? h(
                  fragment,
                  null,
                  h("h3", null, "Отделы"),
                  data.department
                    .filter((x) => x.is_active)
                    .map((x) =>
                      h(
                        Tick,
                        {
                          key: x.id,
                          value: v.departments.includes(x.id),
                          set: () =>
                            put({ departments: toggle(v.departments, x.id) }),
                        },
                        x.name,
                      ),
                    ),
                  h(
                    "div",
                    { className: "note" },
                    "Смены и перерывы будут перераспределены в пределах доступности. Зафиксированные смены и дни без полной потребности сохранятся.",
                  ),
                  historical &&
                    h(
                      "div",
                      { className: "warn" },
                      h(
                        Tick,
                        {
                          value: v.simulation,
                          set: (simulation) => put({ simulation }),
                        },
                        "Включить моделирование и разрешить изменение графика за прошлые даты",
                      ),
                    ),
                )
              : h(
                  fragment,
                  null,
                  h(
                    Field,
                    { label: "Отдел" },
                    h(Select, {
                      list: data.department,
                      value: v.dep,
                      empty: "Все отделы",
                      onChange: (dep2) => put({ dep: dep2, employee: 0 }),
                    }),
                  ),
                  v.what === "schedule" &&
                    h(
                      Field,
                      { label: "Сотрудник" },
                      h(Select, {
                        list: people.filter(
                          (e) => !v.dep || e.department_id === v.dep,
                        ),
                        empty: "Все сотрудники",
                        value: v.employee,
                        onChange: (employee) => put({ employee }),
                      }),
                    ),
                  h(
                    Field,
                    { label: "Формат файла" },
                    h(Select, {
                      list: { csv: "CSV для Excel", json: "JSON" },
                      value: v.format,
                      onChange: (format) => put({ format }),
                    }),
                  ),
                ),
          ),
      h(Footer, {
        submit: imp
          ? "Подтвердить импорт"
          : plan
            ? "Сформировать график"
            : "Скачать файл",
        disabled: imp
          ? !result || result.errorCount > 0
          : plan
            ? !v.departments.length || (historical && !v.simulation)
            : false,
      }),
    ),
  );
}
