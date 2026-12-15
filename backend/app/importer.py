from io import BytesIO
from datetime import time, datetime
from zipfile import ZipFile
from math import isfinite
from openpyxl import load_workbook
from .core import *

EMP, SH, NEED = "Сотрудники", "График смен", "Потребность"
cols = ["Начало смены", "Окончание смены", "Начало перерыва", "Окончание перерыва"]
HEADERS = {
    EMP: [
        "ФИО",
        "Отдел",
        "Ставка, ₽/ч",
        *[s + " по умолчанию" for s in cols],
        "Статус",
    ],
    SH: ["Дата", "Отдел", "ФИО сотрудника", "Статус дня", *cols, "Факт, ч"],
    NEED: ["Дата", "Отдел", "Требуется сотрудников"],
}
CODES = {
    "рабочая смена": WORK,
    "рабочий": WORK,
    "выходной": "DAY_OFF",
    "отпуск": "VACATION",
    "больничный": "SICK_LEAVE",
    "нет данных": "UNKNOWN",
    "без смены": FREE,
}


def number(value, optional=False):
    if optional and value in (None, ""):
        return None
    try:
        n = float(str(value).replace(",", "."))
    except (ValueError, TypeError):
        raise ValueError("Ожидается числовое значение")
    check(isfinite(n) and 0 <= n <= 100000000, "Число вне допустимого диапазона")
    return n


def label(v):
    check(
        isinstance(v, str) and 0 < len(v.strip()) <= 255,
        "Проверьте ФИО и название отдела",
    )
    return " ".join(v.split())


def day_str(v):
    if isinstance(v, datetime):
        return v.date().isoformat()
    for fmt in ("%d.%m.%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(str(v), fmt).date().isoformat()
        except ValueError:
            pass
    raise ValueError("Неверная дата")


def clock(v):
    if v in (None, ""):
        return None
    if isinstance(v, time):
        check(not v.second and not v.microsecond, "Секунды в интервале не допускаются")
        return v.strftime("%H:%M")
    if isinstance(v, str) and v.endswith(":00") and v.count(":") == 2:
        v = v[:-3]
    return time_str(minute(str(v).zfill(5)))


def department(c, depmap, name):
    if name.casefold() not in depmap:
        dep = save(c, "department", dict(name=name))
        c.execute("INSERT INTO planning_rules(department_id) VALUES(?)", (dep,))
        depmap[name.casefold()] = dep
    return depmap[name.casefold()]


def template(c, ts):
    row = c.execute(
        "SELECT id FROM shift_template WHERE shift_start=? AND shift_end=? AND break_start IS ? AND break_end IS ?",
        ts,
    ).fetchone()
    if row:
        return row["id"]
    base = {"08:00": "Утренняя", "10:00": "Поздняя", "12:00": "Вечерняя"}.get(
        ts[0], "Сокращённая" if span(ts) < 480 else "Стандартная"
    )
    name = f"{base} {ts[0]}–{ts[1]}"
    while c.execute("SELECT id FROM shift_template WHERE name=?", (name,)).fetchone():
        name += " +"
    return save(c, "shift_template", dict(name=name, **dict(zip(TIMES, ts))))


def read_file(buf):
    try:
        with ZipFile(BytesIO(buf)) as z:
            check(
                sum(x.file_size for x in z.infolist()) < 64000000,
                "Распакованный файл слишком большой",
            )
        book = load_workbook(
            BytesIO(buf), read_only=True, data_only=True, keep_links=False
        )
        out = {}
        for sheet in HEADERS:
            if sheet not in book.sheetnames:
                continue
            ws = book[sheet]
            check(
                (ws.max_row or 0) <= 60001 and (ws.max_column or 0) <= 100,
                "Слишком много строк или столбцов",
            )
            out[sheet] = list(ws.iter_rows(values_only=True, max_col=100, max_row=None))
        book.close()
        return out
    except Exception as e:
        if isinstance(e, ValueError) and str(e).startswith(
            ("Слишком", "Распакованный")
        ):
            raise
        raise ValueError(
            "Не удалось прочитать книгу. Загрузите файл Excel в формате .xlsx."
        )


def imported(c, book, apply=False):
    c.execute("SAVEPOINT preview")
    errors, warnings, counts, updates = [], [], {}, 0
    deps = {
        x["name"].casefold(): x["id"] for x in c.execute("SELECT * FROM department")
    }
    employees = {
        (e["full_name"].casefold(), e["department_id"]): e["id"]
        for e in c.execute("SELECT * FROM employee")
    }
    seen = set()
    affected = set()
    limits = set()
    for sheet, headers in HEADERS.items():
        rows = book.get(sheet)
        counts[sheet] = 0
        if not rows:
            errors.append(f"Нет листа «{sheet}» или лист пуст")
            continue
        header = [str(x).strip().casefold() for x in rows[0]]
        optional = {"Факт, ч", "Ставка, ₽/ч"}
        missing = [
            x
            for x in headers
            if header.count(x.casefold()) > 1
            or (x not in optional and x.casefold() not in header)
        ]
        if missing:
            errors.append(
                f"{sheet} · отсутствуют или повторяются столбцы «"
                + "», «".join(missing)
                + "»"
            )
            continue
        indexes = [
            header.index(k.casefold()) if k.casefold() in header else len(header)
            for k in headers
        ]
        for i, row in enumerate(rows[1:], 2):
            v = [row[j] if j < len(row) else None for j in indexes]
            if all(x in ("", None) for x in v):
                continue
            counts[sheet] += 1
            where = f"{sheet} · строка {i}"
            try:
                dep = department(c, deps, label(v[1]))
                active = get(c, "department", dep)["is_active"]
                if sheet == EMP:
                    name = label(v[0])
                    key = (name.casefold(), dep)
                    check(key not in seen, "Повтор ФИО в отделе")
                    seen.add(key)
                    ts = tuple(map(clock, v[3:7]))
                    validate_times(ts)
                    rate = number(v[2], True)
                    if rate is None:
                        warnings.append(where + " · не указана ставка")
                    status = str(v[7]).strip().lower()
                    check(
                        status
                        in (
                            "активен",
                            "неактивен",
                            "не активен",
                            "активна",
                            "неактивна",
                        ),
                        "Неизвестный статус сотрудника",
                    )
                    enabled = status.startswith("актив")
                    check(active or not enabled, "Отдел неактивен")
                    eid = employees.get(key)
                    updates += int(bool(eid))
                    eid = save(
                        c,
                        "employee",
                        dict(
                            full_name=name,
                            department_id=dep,
                            shift_template_id=template(c, ts),
                            is_active=enabled,
                            hourly_rate=rate,
                        ),
                        eid,
                    )
                    employees[key] = eid
                    if not enabled:
                        c.execute(
                            "DELETE FROM work_schedule WHERE employee_id=? AND date>=date('now') AND status='WORK'",
                            (eid,),
                        )
                    continue
                d = day_str(v[0])
                r = rules(c, dep)
                if sheet == NEED:
                    key = (sheet, dep, d)
                    check(key not in seen, "Повтор даты и отдела")
                    seen.add(key)
                    n = number(v[2])
                    check(
                        n.is_integer() and n <= 100000,
                        "Потребность должна быть целым числом до 100 000",
                    )
                    updates += int(
                        bool(
                            c.execute(
                                "SELECT id FROM workload WHERE department_id=? AND date=?",
                                (dep, d),
                            ).fetchone()
                        )
                    )
                    demand(c, dep, d, r, [int(n)], False)
                else:
                    eid = employees.get((label(v[2]).casefold(), dep))
                    check(eid, "Сотрудник не найден в этом отделе")
                    key = (sheet, eid, d)
                    check(
                        key not in seen, "Две записи на одну дату для одного сотрудника"
                    )
                    seen.add(key)
                    st = CODES.get(str(v[3]).strip().casefold())
                    check(st, "Неизвестный статус дня")
                    ts = tuple(map(clock, v[4:8]))
                    actual = number(v[8], True)
                    check(
                        actual is None or actual <= 24,
                        "Фактические часы должны быть в пределах суток",
                    )
                    old = c.execute(
                        "SELECT * FROM work_schedule WHERE employee_id=? AND date=?",
                        (eid, d),
                    ).fetchone()
                    updates += int(bool(old))
                    fixed = bool(
                        old and old["is_fixed"] and st == WORK and ts == vector(old)
                    )
                    if old and old["is_fixed"] and not fixed:
                        warnings.append(
                            where + " · будет заменена зафиксированная смена"
                        )
                    if st == WORK:
                        check(
                            (get(c, "employee", eid)["is_active"] and active)
                            or d < date.today().isoformat(),
                            "Сотрудник неактивен",
                        )
                        validate_times(ts, r)
                        if actual is None:
                            warnings.append(
                                where + " · нет фактически отработанных часов"
                            )
                        if r["max_weekly_work_minutes"]:
                            limits.add((eid, monday(d), r["max_weekly_work_minutes"]))
                    else:
                        check(
                            not any(ts),
                            "В нерабочий день время смены должно быть пустым",
                        )
                    availability(
                        c,
                        eid,
                        d,
                        "AVAILABLE" if st in (WORK, FREE) else st,
                        r["operating_start"] if st == FREE else ts[0],
                        r["operating_end"] if st == FREE else ts[1],
                    )
                    schedule(c, eid, dep, d, st, ts, actual, fixed, "IMPORT")
                affected.add((dep, d))
            except ValueError as ex:
                errors.append(f"{where} · {ex}")
        if not counts[sheet]:
            errors.append(f"{sheet} · нет записей")
    for args in limits:
        try:
            validate_week(c, *args)
        except ValueError as e:
            errors.append(str(e))
    days = sorted({d for _, d in affected})
    if apply and not errors:
        bump(c, affected)
    else:
        c.execute("ROLLBACK TO preview")
    c.execute("RELEASE preview")
    return dict(
        counts=counts,
        errors=errors[:100],
        warnings=warnings,
        errorCount=len(errors),
        updates=updates,
        start=days[0] if days else None,
        end=days[-1] if days else None,
    )
