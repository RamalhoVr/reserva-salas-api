-- Up Migration
CREATE TABLE rooms (
  id integer PRIMARY KEY,
  name text NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0)
);
-- Down Migration
DROP TABLE rooms;
