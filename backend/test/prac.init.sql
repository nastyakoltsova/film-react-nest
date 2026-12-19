CREATE TABLE IF NOT EXISTS films (
    id uuid PRIMARY KEY,
    rating double precision NOT NULL,
    director varchar NOT NULL,
    tags text NOT NULL,
    image varchar NOT NULL,
    cover varchar NOT NULL,
    title varchar NOT NULL,
    about varchar NOT NULL,
    description varchar NOT NULL
);

CREATE TABLE IF NOT EXISTS schedules (
    id uuid PRIMARY KEY,
    daytime varchar NOT NULL,
    hall integer NOT NULL,
    rows integer NOT NULL,
    seats integer NOT NULL,
    price double precision NOT NULL,
    taken text NOT NULL DEFAULT '',
    "filmId" uuid NOT NULL REFERENCES films (id)
);

CREATE INDEX IF NOT EXISTS schedules_film_id_idx ON schedules ("filmId");

ALTER TABLE schedules ADD COLUMN IF NOT EXISTS bookings jsonb NOT NULL DEFAULT '[]';
