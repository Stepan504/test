from pydantic import BaseModel, Field, ConfigDict, model_validator
from datetime import date
from typing import Annotated, Literal
from .core import check, minute, validate_times, vector

Name = Annotated[str, Field(min_length=1, max_length=255)]


class Input(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)


class Department(Input):
    name: Name
    description: str = ""
    is_active: bool = True


class Employee(Input):
    full_name: Name
    department_id: int
    shift_template_id: int
    hourly_rate: float | None = Field(default=None, ge=0)
    weekly_hours_norm: float | None = Field(default=None, gt=0, le=168)
    is_active: bool = True


class Times(Input):
    shift_start: str | None = None
    shift_end: str | None = None
    break_start: str | None = None
    break_end: str | None = None


class Template(Times):
    name: Name
    auto_planning_enabled: bool = True
    is_active: bool = True

    @model_validator(mode="after")
    def valid(self):
        validate_times(vector(self.model_dump()))
        return self


class Period(Input):
    date_from: date
    date_to: date


class Plan(Period):
    departments: list[int]
    simulation: bool = False


class Available(Period):
    employee_id: int
    status: str
    available_from: str | None = None
    available_to: str | None = None
    comment: str = ""


class Shift(Times):
    employee_id: int
    date: date
    status: str
    actual_hours: float | None = Field(default=None, ge=0, le=24)
    is_fixed: bool = False
    set_available: bool = False


class Bulk(Period):
    employees: list[int]
    department_id: int
    shift_template_id: int | None = None
    status: str
    set_available: bool = False


class Workload(Input):
    department_id: int
    date: date
    source_type: Literal["MANUAL", "FORECAST"]
    values: list[Annotated[int, Field(ge=0, le=100000)]]
    aht_seconds: int = Field(gt=0, le=7200)
    target_occupancy: float = Field(ge=0.01, le=1)


class Rules(Input):
    operating_start: str
    operating_end: str
    aht_seconds: int = Field(gt=0, le=7200)
    target_occupancy: float = Field(ge=0.01, le=1)
    min_shift_minutes: int
    max_shift_minutes: int
    min_break_minutes: int
    max_break_minutes: int
    max_weekly_work_minutes: int | None = Field(default=None, gt=0, le=10080)
    min_work_before_break: int
    min_work_after_break: int
    allow_shift_movement: bool
    allow_break_movement: bool

    @model_validator(mode="after")
    def valid(self):
        width = minute(self.operating_end) - minute(self.operating_start)
        check(
            30 <= self.min_shift_minutes <= self.max_shift_minutes <= 1440
            and self.min_shift_minutes <= width,
            "Проверьте часы работы отдела и длительность смен",
        )
        check(
            0
            <= self.min_break_minutes
            <= self.max_break_minutes
            < self.min_shift_minutes,
            "Проверьте длительность перерывов",
        )
        for k, v in self.model_dump().items():
            if ("minutes" in k or "work_" in k) and v is not None:
                check(v >= 0 and v % 30 == 0, "Укажите время с шагом 30 минут")
        if self.min_break_minutes:
            check(
                self.min_work_before_break
                + self.min_work_after_break
                + self.min_break_minutes
                <= self.max_shift_minutes,
                "Перерыв не помещается внутри смены",
            )
        return self
