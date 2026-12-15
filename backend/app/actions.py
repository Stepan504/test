from .core import *


def dirty_days(c, dep):
    return [
        (dep, x["date"])
        for x in c.execute(
            "SELECT DISTINCT date FROM workload WHERE department_id=?", (dep,)
        )
    ]


def edit(c, table, payload, id):
    row = payload.model_dump()
    old = get(c, table, id) if id else None
    active = row["is_active"]
    affected = set()
    if table != "employee":
        check(
            not any(
                d["name"].casefold() == row["name"].casefold() and d["id"] != id
                for d in c.execute("SELECT * FROM " + table)
            ),
            "Такое название уже существует",
        )
    if table == "department" and id and not active:
        check(
            not c.execute(
                "SELECT id FROM employee WHERE department_id=? AND is_active=1", (id,)
            ).fetchone(),
            "В отделе есть активные сотрудники",
        )
    if table == "employee":
        dep = row["department_id"]
        check(not active or get(c, "department", dep)["is_active"], "Отдел неактивен")
        check(
            get(c, "shift_template", row["shift_template_id"])["is_active"]
            or (old and old["shift_template_id"] == row["shift_template_id"]),
            "Шаблон неактивен",
        )
        check(
            not any(
                e["id"] != id
                and e["full_name"].casefold() == row["full_name"].casefold()
                for e in c.execute(
                    "SELECT * FROM employee WHERE department_id=?", (dep,)
                )
            ),
            "Такой сотрудник уже есть в отделе",
        )
        affected.update(dirty_days(c, dep))
        if old:
            affected.update(dirty_days(c, old["department_id"]))
            if not active or dep != old["department_id"]:
                c.execute(
                    "DELETE FROM work_schedule WHERE employee_id=? AND date>=date('now') AND status='WORK'",
                    (id,),
                )
                c.execute(
                    "UPDATE work_schedule SET department_id=? WHERE employee_id=? AND date>=date('now')",
                    (dep, id),
                )
    if table == "shift_template" and id:
        for x in c.execute(
            "SELECT DISTINCT department_id FROM employee WHERE shift_template_id=?",
            (id,),
        ):
            affected.update(dirty_days(c, x["department_id"]))
    key = save(c, table, row, id)
    if table == "department" and not id:
        c.execute("INSERT INTO planning_rules(department_id) VALUES(?)", (key,))
    bump(c, affected)
    return get(c, table, key)


def set_rules(c, dep, payload):
    row = payload.model_dump()
    rules(c, dep)
    for s in c.execute(
        "SELECT * FROM work_schedule WHERE department_id=? AND is_fixed=1 AND date>=date('now')",
        (dep,),
    ):
        try:
            validate_times(vector(s), row)
            validate_week(
                c, s["employee_id"], s["date"], row["max_weekly_work_minutes"]
            )
        except ValueError as e:
            raise ValueError(f"Конфликт с фиксацией {s['date']} · {e}")
    c.execute(
        "UPDATE planning_rules SET "
        + ",".join(k + "=?" for k in row)
        + " WHERE department_id=?",
        (*row.values(), dep),
    )
    c.execute(
        "UPDATE workload SET interval_start=?,interval_end=? WHERE department_id=? AND source_type='MANUAL'",
        (row["operating_start"], row["operating_end"], dep),
    )
    bump(c, dirty_days(c, dep))


def previous(c, i, d):
    return c.execute(
        "SELECT * FROM work_schedule WHERE employee_id=? AND date=?", (i, d)
    ).fetchone()


def change_availability(c, p):
    i = p.employee_id
    dep = get(c, "employee", i)["department_id"]
    ds = dates(str(p.date_from), str(p.date_to))
    st = p.status
    check(st in (*OFF, "AVAILABLE"), "Выберите статус доступности")
    free = st == "AVAILABLE"
    a, b = (p.available_from, p.available_to) if free else (None, None)
    if free:
        check(minute(a) < minute(b), "Проверьте границы доступности")
    for day in ds:
        s = previous(c, i, day)
        actual = s["actual_hours"] if s else None
        dep_day = s["department_id"] if s else dep
        if free and s and s["status"] == WORK:
            if a > s["shift_start"] or b < s["shift_end"]:
                check(
                    not s["is_fixed"],
                    f"{day} · снимите фиксацию перед сужением доступности",
                )
                schedule(c, i, dep_day, day, FREE, actual=actual)
        else:
            schedule(c, i, dep_day, day, FREE if free else st, actual=actual)
        availability(c, i, day, st, a, b, p.comment)
    bump(c, [(dep, d) for d in ds])


def edit_day(c, i, d, st, ts, actual, fixed, set_available, bulk=False):
    check(st in (*OFF, WORK, FREE), "Выберите статус дня")
    emp = get(c, "employee", i)
    s = previous(c, i, d)
    dep = (
        s["department_id"]
        if s and d < date.today().isoformat()
        else emp["department_id"]
    )
    a = c.execute(
        "SELECT * FROM employee_availability WHERE employee_id=? AND date=?", (i, d)
    ).fetchone()
    r = rules(c, dep)
    if bulk:
        check(not (s and s["is_fixed"]), "Сначала снимите фиксацию смены")
        actual = s["actual_hours"] if s else None
    if st == WORK:
        check(
            emp["is_active"] and get(c, "department", dep)["is_active"],
            "Неактивный сотрудник или отдел",
        )
        if set_available and (not a or a["status"] == "UNKNOWN"):
            availability(c, i, d, "AVAILABLE", *ts[:2])
            a = dict(status="AVAILABLE", available_from=ts[0], available_to=ts[1])
        check(
            a and a["status"] == "AVAILABLE", "Сначала укажите доступность сотрудника"
        )
        validate_times(ts, r, a)
    else:
        check(
            not fixed and not any(ts),
            "В нерабочий день нельзя указать время или фиксацию",
        )
        if st in OFF:
            availability(c, i, d, st)
        else:
            check(a and a["status"] == "AVAILABLE", "Сначала укажите доступность")
    schedule(c, i, dep, d, st, ts, actual, fixed)
    return dep, r["max_weekly_work_minutes"]


def change(c, p, bulk=False):
    if bulk:
        check(p.employees, "Выберите сотрудников")
        ts = (None,) * 4
        if p.status == WORK:
            t = get(c, "shift_template", p.shift_template_id)
            check(t["is_active"], "Шаблон неактивен")
            ts = vector(t)
        checks = set()
        ds = dates(str(p.date_from), str(p.date_to))
        for i in set(p.employees):
            e = get(c, "employee", i)
            check(e["department_id"] == p.department_id, "Сотрудник из другого отдела")
            for d in ds:
                try:
                    dep, limit = edit_day(
                        c, i, d, p.status, ts, None, False, p.set_available, True
                    )
                    checks.add((i, monday(d), limit))
                except ValueError as ex:
                    raise ValueError(f"{e['full_name']} · {d} · {ex}")
        if p.status == WORK:
            for args in checks:
                validate_week(c, *args)
        bump(c, [(p.department_id, d) for d in ds])
    else:
        d = str(p.date)
        dep, limit = edit_day(
            c,
            p.employee_id,
            d,
            p.status,
            vector(p.model_dump()),
            p.actual_hours,
            p.is_fixed,
            p.set_available,
        )
        if p.status == WORK:
            validate_week(c, p.employee_id, d, limit)
        bump(c, [(dep, d)])


def set_load(c, p):
    dep = p.department_id
    r = rules(c, dep)
    check(get(c, "department", dep)["is_active"], "Неактивный отдел")
    changed = (
        p.aht_seconds != r["aht_seconds"] or p.target_occupancy != r["target_occupancy"]
    )
    if changed:
        c.execute(
            "UPDATE planning_rules SET aht_seconds=?,target_occupancy=? WHERE department_id=?",
            (p.aht_seconds, p.target_occupancy, dep),
        )
    demand(c, dep, str(p.date), r, p.values, p.source_type == "FORECAST")
    bump(c, dirty_days(c, dep) if changed else [(dep, str(p.date))])
