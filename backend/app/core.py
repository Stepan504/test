import os
import sqlite3
from datetime import date, timedelta
from pathlib import Path
from contextlib import contextmanager
import json
from functools import lru_cache

ROOT = Path(__file__).resolve().parents[2]
DB = os.getenv("WFM_DB", str(ROOT / "data" / "wfm.sqlite"))
TIMES = ("shift_start", "shift_end", "break_start", "break_end")
OFF = ("DAY_OFF", "VACATION", "SICK_LEAVE", "UNKNOWN")
WORK = "WORK"
FREE = "NOT_SCHEDULED"


class Conflict(ValueError):
    pass


def check(ok, message):
    if not ok:
        raise ValueError(message)


@contextmanager
def database(write=False, revision=None):
    con = sqlite3.connect(DB, timeout=15, isolation_level=None)
    con.row_factory = lambda cur, row: dict(zip((x[0] for x in cur.description), row))
    try:
        con.execute("PRAGMA foreign_keys=ON")
        con.execute("BEGIN IMMEDIATE" if write else "BEGIN")
        if revision is not None and revision != state(con)["data_revision"]:
            raise Conflict(
                "Данные уже изменились. Обновите страницу и повторите действие."
            )
        yield con
        con.commit()
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def init():
    Path(DB).parent.mkdir(parents=True, exist_ok=True)
    with database() as c:
        c.executescript(
            Path(__file__).with_name("schema.sql").read_text(encoding="utf8")
        )


def state(c):
    return c.execute("SELECT * FROM app_state").fetchone()


def bump(c, pairs=(), clean=False):
    dirty = json.loads(state(c)["dirty"])
    for dep, day in pairs:
        key = f"{dep}/{day}"
        if clean:
            dirty.pop(key, None)
        else:
            dirty[key] = True
    c.execute(
        "UPDATE app_state SET data_revision=data_revision+1,updated_at=CURRENT_TIMESTAMP,dirty=?",
        (json.dumps(dirty),),
    )


def get(c, table, id):
    row = c.execute(f"SELECT * FROM {table} WHERE id=?", (id,)).fetchone()
    check(row, "Запись не найдена")
    return row


def save(c, table, row, id=None, unique=""):
    # Column names are chosen exclusively by the service.
    cols = list(row)
    if id:
        get(c, table, id)
        c.execute(
            f"UPDATE {table} SET " + ",".join(k + "=?" for k in cols) + " WHERE id=?",
            (*row.values(), id),
        )
        return id
    query = (
        f"INSERT INTO {table} ("
        + ",".join(cols)
        + ") VALUES ("
        + ",".join("?" for _ in cols)
        + ")"
    )
    if unique:
        query += f" ON CONFLICT({unique}) DO UPDATE SET " + ",".join(
            k + "=excluded." + k for k in cols
        )
    return c.execute(query + " RETURNING id", tuple(row.values())).fetchone()["id"]


def rules(c, dep):
    r = c.execute(
        "SELECT * FROM planning_rules WHERE department_id=?", (dep,)
    ).fetchone()
    check(r, "Отдел не найден")
    return r


def snapshot(c):
    return {
        t: c.execute("SELECT * FROM " + t).fetchall()
        for t in (
            "department",
            "planning_rules",
            "employee",
            "shift_template",
            "employee_availability",
            "work_schedule",
            "workload",
        )
    }


def dates(start, end):
    a, b = date.fromisoformat(start), date.fromisoformat(end)
    check(0 <= (b - a).days <= 365, "Выберите период от 1 до 366 дней")
    return [(a + timedelta(days=i)).isoformat() for i in range((b - a).days + 1)]


def monday(day):
    d = date.fromisoformat(day)
    return (d - timedelta(days=d.weekday())).isoformat()


@lru_cache(maxsize=256)
def minute(t):
    check(
        isinstance(t, str)
        and len(t) == 5
        and t[2] == ":"
        and t[:2].isdigit()
        and t[3:] in ("00", "30")
        and int(t[:2]) < 24,
        "Введите время с шагом 30 минут",
    )
    return int(t[:2]) * 60 + int(t[3:])


@lru_cache(maxsize=128)
def time_str(m):
    return f"{m // 60:02d}:{m % 60:02d}"


def vector(row):
    return tuple(row.get(k) for k in TIMES)


def span(times):
    a, b, x, y = times
    return minute(b) - minute(a) - (minute(y) - minute(x) if x else 0)


def validate_times(times, rule=None, availability=None):
    start, end, bs, be = times
    a, b = minute(start), minute(end)
    check(b > a, "Смена должна закончиться позже начала")
    check(bool(bs) == bool(be), "Укажите обе границы перерыва")
    pause = 0
    if bs:
        x, y = minute(bs), minute(be)
        check(a < x < y < b, "Перерыв должен быть внутри смены")
        pause = y - x
    if availability:
        check(
            availability["status"] == "AVAILABLE"
            and availability["available_from"] <= start
            and end <= availability["available_to"],
            "Смена выходит за пределы доступности",
        )
    if rule:
        check(
            rule["operating_start"] <= start and end <= rule["operating_end"],
            "Смена выходит за часы работы отдела",
        )
        check(
            rule["min_shift_minutes"] <= b - a <= rule["max_shift_minutes"],
            "Длительность смены не соответствует правилам отдела",
        )
        check(
            rule["min_break_minutes"] <= pause <= rule["max_break_minutes"],
            "Проверьте длительность перерыва по правилам отдела",
        )
        if bs:
            check(
                x - a >= rule["min_work_before_break"]
                and b - y >= rule["min_work_after_break"],
                "Мало рабочего времени до или после перерыва",
            )


def validate_week(c, eid, day, limit):
    if not limit:
        return
    first = monday(day)
    last = (date.fromisoformat(first) + timedelta(days=6)).isoformat()
    total = sum(
        span(vector(s))
        for s in c.execute(
            "SELECT * FROM work_schedule WHERE employee_id=? AND date BETWEEN ? AND ? AND status='WORK'",
            (eid, first, last),
        )
    )
    check(
        total <= limit, f"Превышен недельный лимит {limit / 60:g} ч за неделю с {first}"
    )


def schedule(
    c,
    eid,
    dep,
    day,
    status,
    times=(None,) * 4,
    actual=None,
    fixed=False,
    source="MANUAL",
    run_id=None,
):
    row = dict(
        employee_id=eid,
        department_id=dep,
        date=day,
        status=status,
        actual_hours=actual,
        is_fixed=fixed,
        source=source,
        planning_run_id=run_id,
        **dict(zip(TIMES, times)),
    )
    save(c, "work_schedule", row, unique="employee_id,date")


def availability(c, eid, day, status, a=None, b=None, comment=None):
    row = dict(
        employee_id=eid,
        date=day,
        status=status,
        available_from=a,
        available_to=b,
        comment=comment,
    )
    save(c, "employee_availability", row, unique="employee_id,date")


def demand(c, dep, day, r, values, forecast):
    start, end = map(minute, (r["operating_start"], r["operating_end"]))
    step = 60 if forecast else end - start
    intervals = range(start, end, step)
    check(len(intervals) == len(values), "Заполните все интервалы нагрузки")
    c.execute("DELETE FROM workload WHERE department_id=? AND date=?", (dep, day))
    for m, v in zip(intervals, values):
        save(
            c,
            "workload",
            dict(
                department_id=dep,
                date=day,
                interval_start=time_str(m),
                interval_end=time_str(min(m + step, end)),
                source_type="FORECAST" if forecast else "MANUAL",
                forecast_calls=v if forecast else None,
                required_employees=None if forecast else v,
            ),
        )
