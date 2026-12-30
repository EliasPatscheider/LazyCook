CREATE TABLE recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  position INTEGER NOT NULL UNIQUE,
  name TEXT NOT NULL,
  minutes INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 9999),
  cuisine TEXT NOT NULL,
  ingredients TEXT NOT NULL,
  steps TEXT NOT NULL,
  favorite INTEGER NOT NULL CHECK (favorite IN (0,1))
) STRICT;
PRAGMA user_version = 1;
