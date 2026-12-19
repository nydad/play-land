CREATE TABLE visitors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_key TEXT UNIQUE NOT NULL,
  room TEXT NOT NULL,
  epoch INTEGER NOT NULL,
  seq INTEGER NOT NULL,
  action TEXT NOT NULL,
  event_ms INTEGER NOT NULL,
  lit INTEGER NOT NULL,
  seen_ms INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX visitors_room_seen ON visitors(room, seen_ms);
--> statement-breakpoint
CREATE INDEX visitors_expiry ON visitors(seen_ms);
