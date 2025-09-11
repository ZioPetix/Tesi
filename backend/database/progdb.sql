PRAGMA foreign_keys=ON;
PRAGMA journal_mode=WAL;
BEGIN TRANSACTION;
CREATE TABLE IF NOT EXISTS "assigned_to" (
	"UID"	INTEGER,
	"TID"	INTEGER, date DATETIME not null default current_timestamp,
	PRIMARY KEY("UID","TID"),
	FOREIGN KEY("TID") REFERENCES "todos"("ID") ON DELETE CASCADE,
	FOREIGN KEY("UID") REFERENCES "Users"("ID") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "composed_by" (
	"taskID"	INTEGER,
	"todoID"	INTEGER, date DATETIME not null default current_timestamp,
	PRIMARY KEY("taskID","todoID"),
	FOREIGN KEY("taskID") REFERENCES "tasks"("ID") ON DELETE CASCADE,
	FOREIGN KEY("todoID") REFERENCES "todos"("ID") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "performed_by" (
	"UID"	INTEGER,
	"AID"	INTEGER,
	PRIMARY KEY("UID","AID"),
	FOREIGN KEY("UID") REFERENCES "Users"("ID") ON DELETE SET NULL,
	FOREIGN KEY("AID") REFERENCES "activities"("ID") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "prog_act" (
	"AID"	INTEGER,
	"PID"	INTEGER,
	PRIMARY KEY("AID","PID"),
	FOREIGN KEY("PID") REFERENCES "projects"("ID") ON DELETE SET NULL,
	FOREIGN KEY("AID") REFERENCES "activities"("ID") ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS "contains" (
	"PID"	INTEGER,
	"TID"	INTEGER, date DATETIME not null default current_timestamp,
	FOREIGN KEY("PID") REFERENCES "projects"("ID") ON DELETE CASCADE,
	FOREIGN KEY("TID") REFERENCES "tasks"("ID") ON DELETE CASCADE,
	PRIMARY KEY("PID","TID")
);
CREATE TABLE IF NOT EXISTS "work_in" (
	"UID"	INTEGER,
	"PID"	INTEGER,
	"role"	TEXT, date DATETIME not null default current_timestamp,
	FOREIGN KEY("UID") REFERENCES "Users"("ID") ON DELETE CASCADE,
	FOREIGN KEY("PID") REFERENCES "projects"("ID") ON DELETE CASCADE,
	PRIMARY KEY("UID","PID")
);
CREATE TABLE IF NOT EXISTS "activities" (
	"ID"	INTEGER,
	"type"	TEXT,
	"description"	TEXT, date DATETIME not null default current_timestamp,
	PRIMARY KEY("ID" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "projects" (
	"ID"	INTEGER,
	"name"	TEXT,
	"description"	TEXT,
	"color"	TEXT, creation_date DATETIME not null default current_timestamp,
	PRIMARY KEY("ID" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "tasks" (
	"ID"	INTEGER,
	"name"	TEXT,
	"description"	TEXT, creation_date DATETIME not null default current_timestamp,
	PRIMARY KEY("ID" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "todos" (
	"ID"	INTEGER,
	"name"	TEXT,
	"description"	TEXT,
	creation_date DATETIME not null default current_timestamp, completed integer default 0, expiration_date DATETIME default null,
	PRIMARY KEY("ID" AUTOINCREMENT)
);
CREATE TABLE IF NOT EXISTS "Users" (
	"ID"	INTEGER,
	"email"	TEXT UNIQUE,
	"password"	TEXT,
	"name"	TEXT,
	"surname"	TEXT,
	"isgoogle"	INTEGER,
	"calendar"    TEXT,
	PRIMARY KEY("ID" AUTOINCREMENT)
);
DELETE FROM sqlite_sequence;
INSERT INTO sqlite_sequence VALUES('activities',0);
INSERT INTO sqlite_sequence VALUES('projects',35);
INSERT INTO sqlite_sequence VALUES('tasks',2);
INSERT INTO sqlite_sequence VALUES('todos',12);
INSERT INTO sqlite_sequence VALUES('Users',16);
COMMIT;