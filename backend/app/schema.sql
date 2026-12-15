PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS department(
 id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, description TEXT DEFAULT '', is_active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS planning_rules(
 department_id INTEGER PRIMARY KEY REFERENCES department, operating_start TEXT DEFAULT '08:00', operating_end TEXT DEFAULT '20:00',
 aht_seconds INTEGER DEFAULT 180, target_occupancy REAL DEFAULT 0.85,
 min_shift_minutes INTEGER DEFAULT 450,max_shift_minutes INTEGER DEFAULT 540,
 min_break_minutes INTEGER DEFAULT 30,max_break_minutes INTEGER DEFAULT 60,max_weekly_work_minutes INTEGER,
 min_work_before_break INTEGER DEFAULT 60,min_work_after_break INTEGER DEFAULT 60,
 allow_shift_movement INTEGER DEFAULT 1,allow_break_movement INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS shift_template(
 id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, shift_start TEXT NOT NULL, shift_end TEXT NOT NULL,
 break_start TEXT,break_end TEXT,auto_planning_enabled INTEGER DEFAULT 1,is_active INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS employee(
 id INTEGER PRIMARY KEY, department_id INTEGER NOT NULL REFERENCES department,shift_template_id INTEGER NOT NULL REFERENCES shift_template,
 full_name TEXT NOT NULL,hourly_rate REAL CHECK(hourly_rate>=0),weekly_hours_norm REAL CHECK(weekly_hours_norm>0),
 is_active INTEGER DEFAULT 1, UNIQUE(department_id,full_name)
);
CREATE TABLE IF NOT EXISTS planning_run(
 id INTEGER PRIMARY KEY, department_id INTEGER REFERENCES department,date_from TEXT,date_to TEXT,
 status TEXT,input_revision INTEGER,output_revision INTEGER,input_snapshot TEXT,result_snapshot TEXT,error_message TEXT,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,completed_at TEXT
);
CREATE TABLE IF NOT EXISTS employee_availability(
 id INTEGER PRIMARY KEY,employee_id INTEGER NOT NULL REFERENCES employee,date TEXT NOT NULL,status TEXT NOT NULL,
 available_from TEXT,available_to TEXT,comment TEXT, UNIQUE(employee_id,date)
);
CREATE TABLE IF NOT EXISTS work_schedule(
 id INTEGER PRIMARY KEY, employee_id INTEGER NOT NULL REFERENCES employee,department_id INTEGER NOT NULL REFERENCES department,
 planning_run_id INTEGER REFERENCES planning_run,date TEXT NOT NULL,status TEXT NOT NULL,shift_start TEXT,shift_end TEXT,
 break_start TEXT,break_end TEXT,actual_hours REAL,is_fixed INTEGER NOT NULL DEFAULT 0,source TEXT NOT NULL,
 UNIQUE(employee_id,date)
);
CREATE INDEX IF NOT EXISTS schedule_dates ON work_schedule(department_id,date);
CREATE TABLE IF NOT EXISTS workload(
 id INTEGER PRIMARY KEY,department_id INTEGER NOT NULL REFERENCES department,date TEXT NOT NULL,interval_start TEXT NOT NULL,interval_end TEXT NOT NULL,
 source_type TEXT NOT NULL, forecast_calls INTEGER,required_employees INTEGER,
 UNIQUE(department_id,date,interval_start)
);
CREATE TABLE IF NOT EXISTS app_state(id INTEGER PRIMARY KEY,data_revision INTEGER DEFAULT 0,updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
 dirty TEXT DEFAULT '{}');
INSERT OR IGNORE INTO app_state(id) VALUES(1);
