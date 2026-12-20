CREATE TABLE IF NOT EXISTS scores (
  date TEXT NOT NULL,
  player_id TEXT NOT NULL,
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  time REAL NOT NULL,
  correct INTEGER NOT NULL,
  grid TEXT NOT NULL,
  answers TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (date, player_id)
);
CREATE INDEX IF NOT EXISTS scores_by_date ON scores (date, score DESC, time ASC);
CREATE INDEX IF NOT EXISTS scores_by_player ON scores (player_id, date);
