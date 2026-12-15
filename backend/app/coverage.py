from collections import defaultdict, Counter
from math import ceil
from .core import minute, time_str, span, vector, WORK


def on_line(t, at):
    a, b, x, y = t
    return a <= at < b and not (x and x <= at < y)


def forecast(calls, seconds, occupancy, duration=60):
    return ceil(calls * seconds / (duration * 60 * occupancy) - 1e-10)


def targets(rows, r):
    need = {}
    for row in rows:
        a, b = minute(row["interval_start"]), minute(row["interval_end"])
        n = row["required_employees"]
        if row["source_type"] == "FORECAST":
            n = forecast(
                row["forecast_calls"], r["aht_seconds"], r["target_occupancy"], b - a
            )
        for t in range(a, b, 30):
            need[time_str(t)] = n
    return {
        time_str(t): need.get(time_str(t))
        for t in range(minute(r["operating_start"]), minute(r["operating_end"]), 30)
    }


def index(data, days, deps):
    shifts, loads = defaultdict(list), defaultdict(list)
    for records, dest in [(data["work_schedule"], shifts), (data["workload"], loads)]:
        for x in records:
            if x["date"] in days and x["department_id"] in deps:
                dest[x["department_id"], x["date"]].append(x)
    return shifts, loads


def details(data, days, deps):
    shifts, loads = index(data, set(days), deps)
    rules = {x["department_id"]: x for x in data["planning_rules"]}
    for day in days:
        for dep in deps:
            work = [vector(s) for s in shifts[dep, day] if s["status"] == WORK]
            for t, n in targets(loads[dep, day], rules[dep]).items():
                a = sum(on_line(s, t) for s in work)
                yield dict(
                    department_id=dep,
                    date=day,
                    interval_start=t,
                    interval_end=time_str(minute(t) + 30),
                    required_employees=n,
                    scheduled_employees=a,
                    deficit=max(0, n - a) if n != None else None,
                    surplus=max(0, a - n) if n != None else None,
                    coverage_percent=round(100 * min(n, a) / n, 2) if n else None,
                )


def totals(rows):
    known = [x for x in rows if x["required_employees"] is not None]
    need = sum(x["required_employees"] for x in known)
    missing = sum(x["deficit"] for x in known)
    grouped = defaultdict(list)
    for x in rows:
        grouped[x["date"], x["interval_start"]].append(x)
    series = []
    for (day, t), points in grouped.items():
        valid = [x for x in points if x["required_employees"] is not None]
        series.append(
            dict(
                day=day,
                t=t,
                need=sum(x["required_employees"] for x in valid) if valid else None,
                online=sum(x["scheduled_employees"] for x in points),
                deficit=sum(x["deficit"] for x in valid) if valid else None,
                surplus=sum(x["surplus"] for x in valid) if valid else None,
                partial=len(valid) < len(points),
            )
        )
    series.sort(key=lambda x: (x["day"], x["t"]))
    return dict(
        percent=round(100 * (need - missing) / need, 1) if need else None,
        known=len(known),
        missing=len(rows) - len(known),
        peak=max((x["deficit"] or 0 for x in series), default=0),
        surplus=max((x["surplus"] or 0 for x in series), default=0),
        hours=missing / 2,
        excess=sum(x["surplus"] for x in known) / 2,
        series=series,
    )


def report(data, days, deps):
    rows = list(details(data, days, deps))
    by_day = defaultdict(list)
    for x in rows:
        by_day[x["date"]].append(x)
    daily = {}
    for day in days:
        daily[day] = totals(by_day[day])
        del daily[day]["series"]
    staff = [
        e for e in data["employee"] if e["department_id"] in deps and e["is_active"]
    ]
    counts = Counter()
    for x in data["work_schedule"]:
        if x["department_id"] in deps and x["date"] in daily:
            counts[x["status"]] += 1
            if x["status"] == WORK:
                counts["minutes"] += span(vector(x))
    return dict(
        **totals(rows),
        daily=daily,
        counts=counts,
        people=len(staff),
        intervals=rows if len(days) == 1 else [],
    )
