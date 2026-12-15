import io
import csv
import zipfile
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, HTTPException, Response
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.exceptions import RequestValidationError
from .core import *
from . import importer, optimizer, coverage, models, actions


@asynccontextmanager
async def startup(app):
    init()
    if os.getenv("WFM_DEMO") == "1":
        with database(True) as c:
            if not state(c)["data_revision"]:
                res = importer.imported(
                    c,
                    importer.read_file(
                        (ROOT / "data" / "wfm-practice-data.xlsx").read_bytes()
                    ),
                    True,
                )
                check(not res["errors"], str(res["errors"][:3]))
    yield


app = FastAPI(title="Смена WFM", lifespan=startup)
app.add_middleware(GZipMiddleware, minimum_size=1024)


@app.exception_handler(ValueError)
async def error(req, exc):
    return JSONResponse(
        {"detail": str(exc)}, status_code=409 if isinstance(exc, Conflict) else 422
    )


@app.exception_handler(sqlite3.IntegrityError)
async def constraint(req, exc):
    return JSONResponse(
        {"detail": "Нарушена уникальность или связь записей"}, status_code=409
    )


@app.exception_handler(RequestValidationError)
async def invalid(req, exc):
    msg = exc.errors()[0]["msg"]
    return JSONResponse(
        {
            "detail": msg[13:]
            if msg.startswith("Value error, ")
            else "Проверьте значения полей и диапазоны чисел"
        },
        status_code=422,
    )


def selected(data, dep):
    return [
        d["id"]
        for d in data["department"]
        if (d["id"] == dep if dep else d["is_active"])
    ]


@app.get("/api/state")
def dashboard(start: str, end: str, dep: int = 0):
    with database() as c:
        data = snapshot(c)
        s = state(c)
        days = dates(start, end)
        ids = selected(data, dep)
        dirty = json.loads(s["dirty"])
        return dict(
            **data,
            today=date.today().isoformat(),
            revision=s["data_revision"],
            example=(ROOT / "data" / "wfm-practice-data.xlsx").exists(),
            dirty=any(f"{id}/{d}" in dirty for d in days for id in ids),
            report=coverage.report(data, days, ids),
        )


@app.get("/api/coverage")
def stats(start: str, end: str, dep: int = 0):
    with database() as c:
        data = snapshot(c)
        return coverage.report(data, dates(start, end), selected(data, dep))


def routes(table, path, definition):
    def all_rows():
        with database() as c:
            return c.execute(f"SELECT * FROM {table}").fetchall()

    def one(id: int):
        with database() as c:
            return get(c, table, id)

    app.get("/api/" + path, name="list_" + table)(all_rows)
    if definition:

        def add(payload: definition, rev: int):
            with database(True, rev) as c:
                return actions.edit(c, table, payload, None)

        def patch(id: int, payload: definition, rev: int):
            with database(True, rev) as c:
                return actions.edit(c, table, payload, id)

        app.get("/api/" + path + "/{id}", name="get_" + table)(one)
        app.post("/api/" + path, name="add_" + table)(add)
        app.patch("/api/" + path + "/{id}", name="update_" + table)(patch)


routes("department", "departments", models.Department)
routes("employee", "employees", models.Employee)
routes("shift_template", "shift-templates", models.Template)
routes("employee_availability", "availability", None)
routes("work_schedule", "schedule", None)
routes("workload", "workload", None)


@app.put("/api/availability")
def availability_input(payload: models.Available, rev: int):
    with database(True, rev) as c:
        actions.change_availability(c, payload)


@app.put("/api/schedule")
def update(payload: models.Shift, rev: int):
    with database(True, rev) as c:
        actions.change(c, payload)


@app.post("/api/schedule/bulk")
def bulk(payload: models.Bulk, rev: int):
    with database(True, rev) as c:
        actions.change(c, payload, True)


@app.put("/api/workload")
def workload(payload: models.Workload, rev: int):
    with database(True, rev) as c:
        actions.set_load(c, payload)


@app.post("/api/forecast")
def calculate(payload: models.Workload):
    with database() as c:
        r = rules(c, payload.department_id)
        length = minute(r["operating_end"]) - minute(r["operating_start"])
        return [
            coverage.forecast(
                n,
                payload.aht_seconds,
                payload.target_occupancy,
                min(60, length - 60 * i),
            )
            for i, n in enumerate(payload.values)
            if i * 60 < length
        ]


@app.get("/api/planning-rules/{department_id}")
def get_rules(department_id: int):
    with database() as c:
        return rules(c, department_id)


@app.put("/api/planning-rules/{department_id}")
def update_rules(department_id: int, payload: models.Rules, rev: int):
    with database(True, rev) as c:
        actions.set_rules(c, department_id, payload)


@app.post("/api/planning/run")
def plan(payload: models.Plan, rev: int):
    return optimizer.run(
        rev,
        dates(str(payload.date_from), str(payload.date_to)),
        sorted(set(payload.departments)),
        payload.simulation,
    )


@app.get("/api/planning/runs/{id}")
def lookup_run(id: int):
    with database() as c:
        return get(c, "planning_run", id)


@app.post("/api/import/{action}")
def load(action: str, file: UploadFile, rev: int):
    check(
        action in ("validate", "apply") and file.filename.lower().endswith(".xlsx"),
        "Выберите файл .xlsx",
    )
    check(file.size and file.size <= 12000000, "Выберите файл размером до 12 МБ")
    book = importer.read_file(file.file.read())
    with database(True, rev) as c:
        result = importer.imported(c, book, action == "apply")
        if action == "apply":
            check(not result["errors"], "Импорт отменён. Исправьте ошибки в файле.")
        return result


@app.get("/api/export/{what}")
def export(
    what: str,
    start: str,
    end: str,
    rev: int,
    dep: int = 0,
    employee: int = 0,
    format: str = "csv",
):
    check(
        what in ("schedule", "coverage") and format in ("csv", "json"),
        "Некорректный формат",
    )
    days = dates(start, end)
    with database(revision=rev) as c:
        data = snapshot(c)
    depts = {d["id"]: d["name"] for d in data["department"]}
    names = {e["id"]: e["full_name"] for e in data["employee"]}
    rows = []
    if what == "schedule":
        for s in sorted(
            data["work_schedule"], key=lambda x: (x["date"], x["employee_id"])
        ):
            if (
                not start <= s["date"] <= end
                or (dep and dep != s["department_id"])
                or (employee and s["employee_id"] != employee)
            ):
                continue
            rows.append(
                dict(
                    employee_id=s["employee_id"],
                    employee_name=names[s["employee_id"]],
                    department=depts[s["department_id"]],
                    date=s["date"],
                    status=s["status"],
                    **{t: s[t] for t in TIMES},
                    planned_hours=span(vector(s)) / 60 if s["status"] == WORK else 0,
                    actual_hours=s["actual_hours"],
                    is_fixed=bool(s["is_fixed"]),
                )
            )
    else:
        for x in coverage.details(data, days, selected(data, dep)):
            rows.append(dict(department=depts[x.pop("department_id")], **x))
    check(rows, "Нет данных для выгрузки за этот период")
    if format == "json":
        body = json.dumps(rows, ensure_ascii=False, indent=2)
    else:
        buf = io.StringIO()
        writer = csv.writer(buf, delimiter=";")
        writer.writerow(rows[0].keys())
        for row in rows:
            writer.writerow(
                [
                    "'" + v
                    if isinstance(v, str) and v.startswith(("=", "+", "-", "@"))
                    else v
                    for v in row.values()
                ]
            )
        body = buf.getvalue().encode("utf-8-sig")
    return Response(
        body,
        media_type="text/csv" if format == "csv" else "application/json",
        headers={
            "Content-Disposition": f'attachment; filename="{what}-{start}-{end}.{format}"'
        },
    )


@app.get("/api/example")
def example():
    if not (ROOT / "data" / "wfm-practice-data.xlsx").exists():
        raise HTTPException(404, "Пример не установлен")
    return FileResponse(
        ROOT / "data" / "wfm-practice-data.xlsx", filename="wfm-practice-data.xlsx"
    )


@app.get("/api/source")
def source():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for pattern in [
            "backend/app/*.py",
            "backend/app/*.sql",
            "backend/requirements.txt",
            "backend/tests/*.py",
            "frontend/src/*",
            "frontend/*.ts",
            "frontend/*.json",
            "frontend/index.html",
            "frontend/dist/**/*",
            "README.md",
            ".gitignore",
        ]:
            for path in ROOT.glob(pattern):
                if path.is_file():
                    z.write(path, "wfm/" + str(path.relative_to(ROOT)))
    return Response(
        buf.getvalue(),
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="smena-wfm.zip"'},
    )


dist = ROOT / "frontend" / "dist"
app.mount(
    "/", StaticFiles(directory=str(dist), html=True, check_dir=False), name="frontend"
)
