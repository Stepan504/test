import { h, fragment } from "./dom.js";
import { useState } from "./dom.js";
import {
  PenLine,
  ArrowRight,
  ArrowUpDown,
  CalendarDays,
  UserRoundCheck,
  UsersRound,
} from "./icons.js";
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
} from "./lib.js";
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
  return h(
    "div",
    { className: "panel" },
    h(
      "div",
      { className: "filters" },
      staff &&
        h(
          fragment,
          null,
          h(SearchBox, { value: filter, set: setFilter }),
          h(DepartmentFilter, null),
        ),
      h(Select, {
        list: { 0: "Все статусы", 1: "Активные", 2: "Неактивные" },
        label: "Статус",
        value: active,
        onChange: setActive,
      }),
      h("span", { className: "push muted" }, "Всего ", rows.length),
    ),
    h(
      "div",
      { className: "scroll" },
      h(
        "table",
        { className: "list" },
        h(
          "thead",
          null,
          h(
            "tr",
            null,
            staff
              ? h(
                  fragment,
                  null,
                  h(
                    "th",
                    null,
                    h(
                      "button",
                      { onClick: () => setRev(!reverse) },
                      "Сотрудник ",
                      h(ArrowUpDown, { size: 15 }),
                    ),
                  ),
                  h("th", null, "Отдел"),
                  h("th", null, "Смена"),
                  h("th", null, "Норма в неделю"),
                  h("th", null, "Ставка, ₽/ч"),
                )
              : departments
                ? h(
                    fragment,
                    null,
                    h("th", null, "Отдел"),
                    h("th", null, "Сотрудники"),
                    h("th", null, "Часы работы"),
                  )
                : h(
                    fragment,
                    null,
                    h("th", null, "Шаблон"),
                    h("th", null, "Время"),
                    h("th", null, "Перерыв"),
                    h("th", null, "Работа"),
                    h("th", null, "Автопланирование"),
                  ),
            h("th", null, "Статус"),
            h("th", null),
          ),
        ),
        h(
          "tbody",
          null,
          rows.map((e) => {
            let t = staff ? templates[e.shift_template_id] : e;
            return h(
              "tr",
              { key: e.id },
              staff
                ? h(
                    fragment,
                    null,
                    h("td", null, h(Person, { e, sub: false })),
                    h("td", null, deps[e.department_id].name),
                    h("td", null, t.shift_start, "–", t.shift_end),
                    h(
                      "td",
                      null,
                      e.weekly_hours_norm
                        ? fmt(e.weekly_hours_norm) + " ч"
                        : "—",
                    ),
                    h("td", null, fmt(e.hourly_rate)),
                  )
                : departments
                  ? h(
                      fragment,
                      null,
                      h(
                        "td",
                        null,
                        h("b", null, e.name),
                        h("small", null, e.description),
                      ),
                      h(
                        "td",
                        null,
                        h(
                          "button",
                          {
                            className: "link",
                            onClick: () => go("employees", e.id),
                          },
                          h(UsersRound, null),
                          people.filter(
                            (x) => x.is_active && x.department_id === e.id,
                          ).length,
                          " ",
                          "активных",
                        ),
                      ),
                      h(
                        "td",
                        null,
                        data.planning_rules.find(
                          (r) => r.department_id === e.id,
                        ).operating_start,
                        "–",
                        data.planning_rules.find(
                          (r) => r.department_id === e.id,
                        ).operating_end,
                      ),
                    )
                  : h(
                      fragment,
                      null,
                      h("td", null, h("b", null, e.name)),
                      h("td", null, t.shift_start, "–", t.shift_end),
                      h(
                        "td",
                        null,
                        t.break_start ? t.break_start + "–" + t.break_end : "—",
                      ),
                      h("td", null, fmt(hours(e)), " ч"),
                      h(
                        "td",
                        null,
                        e.auto_planning_enabled ? "Разрешено" : "Отключено",
                      ),
                    ),
              h(
                "td",
                null,
                h(
                  "span",
                  { className: "badge " + (e.is_active ? "yes" : "") },
                  e.is_active ? "Активен" : "Неактивен",
                ),
              ),
              h(
                "td",
                null,
                h(
                  "div",
                  { className: "flex items-center justify-end gap-3" },
                  departments &&
                    h(
                      "button",
                      {
                        className: "link",
                        onClick: () => go("schedule", e.id),
                      },
                      "График",
                      h(ArrowRight, null),
                    ),
                  h(
                    "button",
                    {
                      className: "mini",
                      onClick: () => open(page, { e }),
                      "aria-label": "Редактировать",
                    },
                    h(PenLine, { size: 17 }),
                  ),
                ),
              ),
            );
          }),
        ),
      ),
    ),
    !rows.length && h("div", { className: "empty" }, "Нет записей"),
  );
}
export function TimeFields({ v, put }) {
  return h(
    fragment,
    null,
    h(
      "div",
      { className: "two" },
      ["shift_start", "shift_end", "break_start", "break_end"].map((k, i) =>
        h(
          Field,
          {
            key: k,
            label: [
              "Начало смены",
              "Окончание смены",
              "Начало перерыва",
              "Конец перерыва",
            ][i],
          },
          h("input", {
            type: "time",
            required: i < 2,
            step: 1800,
            value: v[k] || "",
            onChange: (e) => put({ [k]: e.target.value || null }),
          }),
        ),
      ),
    ),
    h(
      "div",
      { className: "note flex justify-between" },
      h("span", null, "Работа ", h("b", null, fmt(hours(v)), " ч")),
      h(
        "span",
        null,
        "Перерыв ",
        h("b", null, mins(v.break_end) - mins(v.break_start), " мин"),
      ),
    ),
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
    return h(
      Modal,
      { title: "Итоги за период" },
      h(
        "div",
        { className: "body" },
        h("h3", null, pretty(start), " – ", pretty(end)),
        Object.entries({
          WORK: "Рабочие смены",
          DAY_OFF: "Выходные",
          SICK_LEAVE: "Дни на больничном",
          VACATION: "Дни отпуска",
          NOT_SCHEDULED: "Доступен без смены",
        }).map(([k, n]) =>
          h(
            "div",
            { key: k, className: "valueRow" },
            n,
            h("b", null, data.report.counts[k] || 0),
          ),
        ),
        h(
          "div",
          { className: "valueRow" },
          "Часы без перерывов",
          h("b", null, fmt((data.report.counts.minutes || 0) / 60)),
        ),
        h(
          "button",
          { className: "btn primary", onClick: () => go("coverage") },
          "Открыть покрытие",
        ),
      ),
    );
  if (kind === "person")
    return h(
      Modal,
      { wide: true, title: "Карточка сотрудника" },
      h(
        "div",
        { className: "body" },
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
              deps[e.department_id].name,
              " ·",
              " ",
              e.is_active ? "Активен" : "Неактивен",
            ),
          ),
          h(
            "button",
            {
              className: "btn push",
              onClick: () => open("employees", { e }),
            },
            h(PenLine, null),
            "Изменить",
          ),
        ),
        h(
          "div",
          { className: "two note" },
          [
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
          ].map(([a, b]) =>
            h("div", { key: a }, a, h("strong", { className: "value" }, b)),
          ),
        ),
        h("h3", null, pretty(w[0], false), " – ", pretty(w[6])),
        h(
          "div",
          { className: "miniWeek" },
          w.map((d, i) =>
            h(
              "button",
              { key: d, onClick: () => open("shift", { e, d }) },
              days[i],
              " ",
              Number(d.slice(8)),
              h(Block, { small: true, s: sh[e.id + "/" + d] }),
            ),
          ),
        ),
        h(
          "p",
          null,
          "Запланировано за неделю",
          " ",
          h(
            "b",
            null,
            fmt(w.reduce((n, d) => n + hours(sh[e.id + "/" + d]), 0)),
            " ч",
          ),
        ),
        h(
          "div",
          { className: "actions" },
          h(
            "button",
            {
              className: "btn",
              onClick: () => open("available", { e, d: date }),
            },
            h(UserRoundCheck, null),
            "Доступность",
          ),
          h(
            "button",
            {
              className: "btn primary",
              onClick: () => go("schedule", e.department_id, e.id),
            },
            h(CalendarDays, null),
            "Личный график",
          ),
        ),
      ),
    );
  const key = staff ? "full_name" : "name";
  return h(
    Modal,
    {
      title: e
        ? "Редактирование" +
          (staff ? " сотрудника" : dept ? " отдела" : " шаблона")
        : staff
          ? "Новый сотрудник"
          : dept
            ? "Новый отдел"
            : "Новый шаблон",
    },
    h(
      "form",
      {
        onSubmit: (ev) => {
          ev.preventDefault();
          send(
            (kind === "templates" ? "shift-templates" : kind) +
              (e ? "/" + e.id : ""),
            v,
            e ? "PATCH" : "POST",
          );
        },
      },
      h(
        Field,
        { label: staff ? "ФИО" : "Название" },
        h("input", {
          required: true,
          maxLength: 255,
          value: v[key] || "",
          onChange: (x) => put({ [key]: x.target.value }),
        }),
      ),
      staff
        ? h(
            fragment,
            null,
            h(
              Field,
              { label: "Отдел" },
              h(Select, {
                list: departments,
                value: v.department_id,
                onChange: (department_id) => put({ department_id }),
              }),
            ),
            h(
              Field,
              { label: "Шаблон смены" },
              h(Select, {
                list: options,
                value: v.shift_template_id,
                onChange: (shift_template_id) => put({ shift_template_id }),
              }),
            ),
            !options.length &&
              h(
                "button",
                {
                  type: "button",
                  className: "link",
                  onClick: () => open("templates"),
                },
                "Сначала создайте шаблон",
              ),
            h(
              "div",
              { className: "two" },
              ["hourly_rate", "weekly_hours_norm"].map((k, i) =>
                h(
                  Field,
                  {
                    key: k,
                    label: i ? "Норма часов в неделю" : "Ставка, ₽/ч",
                  },
                  h("input", {
                    type: "number",
                    step: ".01",
                    min: i ? 0.01 : 0,
                    max: i ? 168 : void 0,
                    value: v[k] ?? "",
                    onChange: (x) =>
                      put({
                        [k]: x.target.value === "" ? null : +x.target.value,
                      }),
                  }),
                ),
              ),
            ),
          )
        : dept
          ? h(
              Field,
              { label: "Описание" },
              h("textarea", {
                value: v.description || "",
                onChange: (x) => put({ description: x.target.value }),
              }),
            )
          : h(
              fragment,
              null,
              h(TimeFields, { v, put }),
              h(
                Tick,
                {
                  value: v.auto_planning_enabled,
                  set: (auto_planning_enabled) =>
                    put({ auto_planning_enabled }),
                },
                "Использовать в автопланировании",
              ),
            ),
      h(
        Tick,
        { value: v.is_active, set: (is_active) => put({ is_active }) },
        "Активен",
      ),
      staff &&
        e &&
        (!v.is_active || e.department_id !== v.department_id) &&
        h(
          "div",
          { className: "warn" },
          "Рабочие смены с сегодняшнего дня будут отменены. История сохранится.",
        ),
      h(Footer, {
        disabled: staff && (!v.department_id || !v.shift_template_id),
      }),
    ),
  );
}
