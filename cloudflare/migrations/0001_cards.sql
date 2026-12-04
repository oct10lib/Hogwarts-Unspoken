CREATE TABLE IF NOT EXISTS birthday_cards (
  id TEXT PRIMARY KEY,
  player_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS birthday_cards_created ON birthday_cards(created_at, id);
CREATE TABLE IF NOT EXISTS inbox_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
