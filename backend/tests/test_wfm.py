import io
import csv
from fastapi.testclient import TestClient
import pytest
from app import core, importer, coverage
from app.main import app

sample = core.ROOT / "data" / "wfm-practice-data.xlsx"


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(core, "DB", str(tmp_path / "test.sqlite"))
    monkeypatch.setenv("WFM_DEMO", "0")
    with TestClient(app) as c:
        yield c


def upload(client, action, revision):
    return client.post(
        "/api/import/" + action + "?rev=" + str(revision),
        files={"file": ("example.xlsx", sample.read_bytes())},
    )


@pytest.mark.skipif(not sample.exists(), reason="Пример книги не загружен")
def test_book(client):
    r = upload(client, "validate", 0).json()
    assert r["counts"] == {"Сотрудники": 50, "График смен": 1644, "Потребность": 90}
    assert r["errors"] == [] and len(r["warnings"]) == 570
    assert client.get("/api/employees").json() == []
    assert upload(client, "apply", 0).status_code == 200
    assert upload(client, "apply", 0).status_code == 409
    assert upload(client, "apply", 1).json()["updates"] == 1784
    assert len(client.get("/api/schedule").json()) == 1644
    query = "start=2026-12-14&end=2026-12-20"
    report = client.get("/api/coverage?" + query).json()
    assert report["percent"] == 61.8 and report["counts"]["minutes"] == 75300
    export = client.get("/api/export/schedule?rev=2&format=json&" + query).json()
    assert len(export) == 330
    assert sum(x["planned_hours"] for x in export) == 1255
    lines = client.get("/api/export/coverage?rev=2&" + query)
    records = list(
        csv.DictReader(io.StringIO(lines.content.decode("utf-8-sig")), delimiter=";")
    )
    assert len(records) == 504
    assert sum(float(x["deficit"] or "0") for x in records) == 2 * report["hours"]
    assert records[0]["required_employees"] == ""
    assert client.get("/api/export/schedule?rev=1&" + query).status_code == 409
    # Invalid new rows must leave the entire previous import intact.
    book = importer.read_file(sample.read_bytes())
    book[importer.SH].append(book[importer.SH][1])
    book[importer.EMP][1] = ("Изменено", *book[importer.EMP][1][1:])
    book[importer.NEED][1] = ("invalid", "Отдел", "x")
    with core.database(True) as c:
        result = importer.imported(c, book, True)
        assert result["errorCount"] >= 2 and core.state(c)["data_revision"] == 2
        assert (
            c.execute("SELECT id FROM employee WHERE full_name='Изменено'").fetchone()
            is None
        )


def test_rates():
    assert coverage.forecast(120, 180, 0.85) == 8
    assert not coverage.on_line(("09:00", "18:00", "13:00", "14:00"), "13:00")
    assert coverage.on_line(("09:00", "18:00", "13:00", "14:00"), "14:00")
    rows = [
        dict(
            date="2026-12-16",
            interval_start="10:00",
            department_id=i,
            required_employees=2,
            scheduled_employees=n,
            surplus=max(n - 2, 0),
            deficit=max(2 - n, 0),
        )
        for i, n in enumerate([4, 0])
    ]
    assert coverage.totals(rows)["percent"] == 50


@pytest.fixture
def team(client):
    rev = 0

    def execute(url, data, code=200, method="POST"):
        nonlocal rev
        res = client.request(method, "/api/" + url + "?rev=" + str(rev), json=data)
        assert res.status_code == code, res.text
        if code == 200:
            rev += 1
        return res.json()

    execute("departments", dict(name="Отдел"))
    execute("departments", dict(name="ОТДЕЛ"), 422)
    execute(
        "shift-templates",
        dict(
            name="Утро",
            shift_start="08:00",
            shift_end="17:00",
            break_start="12:00",
            break_end="13:00",
        ),
    )
    for i in [1, 2]:
        execute(
            "employees",
            dict(full_name="Работник " + str(i), department_id=1, shift_template_id=1),
        )
    execute("departments/1", dict(name="Отдел", is_active=False), 422, "PATCH")
    return execute


def test_planning_and_rules(client, team):
    day = "2034-01-02"
    period = dict(date_from=day, date_to=day)
    plan = dict(**period, departments=[1])
    team(
        "planning/run",
        dict(date_from="2020-03-01", date_to="2020-03-01", departments=[1]),
        422,
    )
    team("planning/run", plan, 422)
    team(
        "workload",
        dict(
            department_id=1,
            date=day,
            source_type="MANUAL",
            values=[1],
            aht_seconds=180,
            target_occupancy=0.85,
        ),
        200,
        "PUT",
    )
    assert team("planning/run", plan)["changed"] == 0
    for i in [1, 2]:
        team(
            "availability",
            dict(
                employee_id=i,
                status="AVAILABLE",
                available_from="08:00",
                available_to="20:00",
                **period,
            ),
            200,
            "PUT",
        )
    fixed = dict(
        employee_id=1,
        date=day,
        status="WORK",
        shift_start="08:00",
        shift_end="17:00",
        break_start="12:00",
        break_end="13:00",
        is_fixed=True,
    )
    team("schedule", dict(fixed, break_start="12:15"), 422, "PUT")
    team("schedule", fixed, 200, "PUT")
    r = team("planning/run", plan)
    assert r["changed"] == 1 and r["percent"] == 100
    shifts = client.get("/api/schedule").json()
    assert shifts[0]["is_fixed"] and shifts[0]["break_start"] == "12:00"
    assert shifts[1]["shift_end"] == "20:00" and shifts[1]["break_start"] >= "13:00"
    team(
        "schedule/bulk",
        dict(employees=[2, 1], department_id=1, status="DAY_OFF", **period),
        422,
    )
    assert client.get("/api/schedule").json() == shifts
    r = client.get("/api/planning-rules/1").json()
    team("planning-rules/1", dict(r, max_shift_minutes=480), 422, "PUT")
    team("availability", dict(employee_id=1, status="SICK_LEAVE", **period), 200, "PUT")
    assert client.get("/api/schedule").json()[0]["status"] == "SICK_LEAVE"
    team("schedule", fixed, 422, "PUT")
    team(
        "workload",
        dict(
            department_id=1,
            date=day,
            source_type="FORECAST",
            values=[120] * 12,
            aht_seconds=180,
            target_occupancy=0.85,
        ),
        200,
        "PUT",
    )
    assert len(client.get("/api/workload").json()) == 12
    assert client.get("/api/coverage?start=" + day + "&end=" + day).json()["peak"] == 8


def test_week_outside_window(client, team):
    r = client.get("/api/planning-rules/1").json()
    team("planning-rules/1", dict(r, max_weekly_work_minutes=480), 200, "PUT")
    team(
        "availability",
        dict(
            employee_id=1,
            status="AVAILABLE",
            available_from="08:00",
            available_to="20:00",
            date_from="2034-01-02",
            date_to="2034-01-03",
        ),
        200,
        "PUT",
    )
    shift = dict(
        employee_id=1,
        status="WORK",
        shift_start="08:00",
        shift_end="17:00",
        break_start="12:00",
        break_end="13:00",
    )
    team("schedule", dict(shift, date="2034-01-02"), 200, "PUT")
    team("schedule", dict(shift, date="2034-01-03"), 422, "PUT")
    team(
        "workload",
        dict(
            department_id=1,
            date="2034-01-03",
            source_type="MANUAL",
            values=[2],
            aht_seconds=180,
            target_occupancy=0.85,
        ),
        200,
        "PUT",
    )
    res = team(
        "planning/run",
        dict(date_from="2034-01-03", date_to="2034-01-03", departments=[1]),
    )
    assert res["changed"] == 0 and res["percent"] == 0
