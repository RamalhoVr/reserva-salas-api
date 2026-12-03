-- Up Migration
CREATE TABLE reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id integer NOT NULL REFERENCES rooms(id),
  starts_at timestamptz NOT NULL,
  token_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz
);
-- Uma reserva cancelada mantém o histórico e libera a vaga para outra pessoa.
CREATE UNIQUE INDEX active_room_slot ON reservations(room_id, starts_at) WHERE cancelled_at IS NULL;
-- Down Migration
DROP TABLE reservations;
