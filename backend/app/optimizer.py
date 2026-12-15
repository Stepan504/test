from collections import defaultdict
from ortools.sat.python import cp_model
from .core import *
from .coverage import index, targets, on_line, report


def options(r, t, a, old):
    if not (t["is_active"] and t["auto_planning_enabled"]):
        return []
    choices = set()
    if old and old["status"] == WORK:
        choices.add(vector(old))
    for base in tuple(choices | {vector(t)}):
        start, end, x, y = base
        length = minute(end) - minute(start)
        pause = minute(y) - minute(x) if x else 0
        starts = [minute(start)]
        if r["allow_shift_movement"]:
            starts = range(
                minute(a["available_from"]), minute(a["available_to"]) - length + 1, 30
            )
        for m in starts:
            breaks = [minute(x) if x else None]
            if pause and r["allow_break_movement"]:
                breaks = range(
                    m + r["min_work_before_break"],
                    m + length - pause - r["min_work_after_break"] + 1,
                    30,
                )
            for p in breaks:
                choices.add(
                    (
                        time_str(m),
                        time_str(m + length),
                        time_str(p) if p else None,
                        time_str(p + pause) if p else None,
                    )
                )
    valid = []
    for choice in sorted(choices, key=str):
        try:
            validate_times(choice, r, a)
        except ValueError:
            continue
        valid.append(choice)
    return valid


def solve(data, days, deps):
    shifts, loads = index(data, set(days), deps)
    templates = {t["id"]: t for t in data["shift_template"]}
    av = {(a["employee_id"], a["date"]): a for a in data["employee_availability"]}
    old = {(s["employee_id"], s["date"]): s for s in data["work_schedule"]}
    updates = []
    planned = []
    approximate = False
    for dep in deps:
        r = next(x for x in data["planning_rules"] if x["department_id"] == dep)
        people = [
            e for e in data["employee"] if e["department_id"] == dep and e["is_active"]
        ]
        weeks = defaultdict(list)
        for d in days:
            target = targets(loads[dep, d], r)
            if None not in target.values():
                weeks[monday(d)].append((d, target))
                planned.append((dep, d))
        for week, group in weeks.items():
            selected = {d for d, _ in group}
            model = cp_model.CpModel()
            variants = {}
            minutes = defaultdict(list)
            limits = r["max_weekly_work_minutes"]
            ids = {e["id"] for e in people}
            if limits:
                for s in data["work_schedule"]:
                    if (
                        s["employee_id"] in ids
                        and s["status"] == WORK
                        and monday(s["date"]) == week
                        and s["date"] not in selected
                    ):
                        minutes[s["employee_id"]].append(span(vector(s)))
            misses, extras, changes = [], [], []
            for d, target in group:
                line = defaultdict(list)
                for e in people:
                    i = e["id"]
                    t = templates[e["shift_template_id"]]
                    a = av.get((i, d))
                    s = old.get((i, d))
                    working = s and s["status"] == WORK
                    if s and s["department_id"] != dep:
                        continue
                    if working and (
                        s["is_fixed"]
                        or not (t["is_active"] and t["auto_planning_enabled"])
                    ):
                        try:
                            check(a, "Нет доступности")
                            validate_times(vector(s), r, a)
                        except ValueError as ex:
                            raise ValueError(f"{e['full_name']} · {d} · {ex}")
                        minutes[i].append(span(vector(s)))
                        for time in target:
                            if on_line(vector(s), time):
                                line[time].append(1)
                        continue
                    if not a or a["status"] != "AVAILABLE":
                        continue
                    choices = options(r, t, a, s)
                    if not choices and not working:
                        continue
                    variables = []
                    for choice in choices:
                        var = model.new_bool_var("")
                        variables.append((var, choice))
                        for time in target:
                            if on_line(choice, time):
                                line[time].append(var)
                        minutes[i].append(span(choice) * var)
                        if working and choice == vector(s):
                            changes.append(1 - var)
                            model.add_hint(var, 1)
                        else:
                            if not working:
                                changes.append(var)
                            model.add_hint(var, 0)
                    model.add_at_most_one(v for v, _ in variables)
                    variants[i, d] = variables
                for time, n in target.items():
                    miss = model.new_int_var(0, n, "")
                    extra = model.new_int_var(0, len(people), "")
                    model.add(sum(line[time]) + miss - extra == n)
                    misses.append(miss)
                    extras.append(extra)
            if limits:
                for v in minutes.values():
                    model.add(sum(v) <= limits)
            # One deficit slot costs more than every possible surplus and change.
            model.minimize(
                (sum(misses) * (len(extras) * len(people) + 1) + sum(extras))
                * (len(variants) + 1)
                + sum(changes)
            )
            solver = cp_model.CpSolver()
            solver.parameters.max_time_in_seconds = 2.5
            solver.parameters.num_search_workers = 4
            status = solver.solve(model)
            check(
                status in (cp_model.OPTIMAL, cp_model.FEASIBLE),
                "Не удалось подобрать допустимый график. Проверьте недельные лимиты и фиксации.",
            )
            approximate |= status != cp_model.OPTIMAL
            for (i, d), variables in variants.items():
                choice = next((v for var, v in variables if solver.value(var)), None)
                s = old.get((i, d))
                if (choice and s and vector(s) == choice) or (
                    not choice and (not s or s["status"] != WORK)
                ):
                    continue
                if choice:
                    validate_times(choice, r, av[i, d])
                updates.append(
                    dict(
                        eid=i,
                        dep=dep,
                        day=d,
                        status=WORK if choice else FREE,
                        times=choice or (None,) * 4,
                        actual=s["actual_hours"] if s else None,
                        source="AUTO",
                    )
                )
    check(
        planned, "Нет полной потребности на выбранные даты. Заполните нагрузку отдела."
    )
    return updates, planned, approximate


def run(revision, days, deps, simulation):
    check(
        simulation or days[0] >= date.today().isoformat(),
        "Для прошлых дат включите режим моделирования",
    )
    with database(True, revision) as c:
        data = snapshot(c)
        active = {d["id"] for d in data["department"] if d["is_active"]}
        check(deps and set(deps) <= active, "Выберите активные отделы")
        run_id = save(
            c,
            "planning_run",
            dict(
                date_from=days[0],
                date_to=days[-1],
                department_id=deps[0] if len(deps) == 1 else None,
                status="IN_PROGRESS",
                input_revision=revision,
                input_snapshot=json.dumps(
                    dict(data=data, deps=deps, simulation=simulation),
                    ensure_ascii=False,
                ),
            ),
        )
    try:
        updates, planned, approx = solve(data, days, deps)
        with database(True, revision) as c:
            for u in updates:
                schedule(c, run_id=run_id, **u)
            bump(c, planned, True)
            new = snapshot(c)
            metrics = report(new, days, deps)
            result = dict(
                id=run_id,
                changed=len(updates),
                skipped=len(days) * len(deps) - len(planned),
                approx=approx,
                percent=metrics["percent"],
                hours=metrics["hours"],
                peak=metrics["peak"],
            )
            history = dict(
                result=result,
                assignments=[
                    s
                    for s in new["work_schedule"]
                    if s["department_id"] in deps and s["date"] in days
                ],
                metrics=metrics,
            )
            c.execute(
                "UPDATE planning_run SET output_revision=?,status='SUCCESS',result_snapshot=?,completed_at=CURRENT_TIMESTAMP WHERE id=?",
                (revision + 1, json.dumps(history), run_id),
            )
        return result
    except Exception as e:
        with database(True) as c:
            c.execute(
                "UPDATE planning_run SET status='ERROR',error_message=?,completed_at=CURRENT_TIMESTAMP WHERE id=?",
                (str(e), run_id),
            )
        raise
