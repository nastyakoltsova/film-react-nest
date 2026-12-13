import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  AfishaRepository,
  FilmRecord,
  OrderRecord,
  StoredSession,
  seatPlace,
} from './afisha.repository';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every((item: unknown) => typeof item === 'string');

function isStoredSession(value: unknown): value is StoredSession {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.daytime === 'string' &&
    (typeof value.hall === 'string' || typeof value.hall === 'number') &&
    typeof value.rows === 'number' &&
    typeof value.seats === 'number' &&
    typeof value.price === 'number' &&
    isStringArray(value.taken)
  );
}

function isFilmRecord(value: unknown): value is FilmRecord {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.rating === 'number' &&
    typeof value.director === 'string' &&
    typeof value.title === 'string' &&
    typeof value.about === 'string' &&
    typeof value.description === 'string' &&
    typeof value.image === 'string' &&
    typeof value.cover === 'string' &&
    isStringArray(value.tags) &&
    Array.isArray(value.schedule) &&
    value.schedule.every(isStoredSession)
  );
}

function isFilmCatalog(value: unknown): value is FilmRecord[] {
  return Array.isArray(value) && value.every(isFilmRecord);
}

export class MemoryRepository extends AfishaRepository {
  private readonly orders: OrderRecord[] = [];

  constructor(private readonly films: FilmRecord[]) {
    super();
  }

  static async create(): Promise<MemoryRepository> {
    const data = await readFile(
      join(__dirname, '../../test/mongodb_initial_stub.json'),
      'utf8',
    );
    const films: unknown = JSON.parse(data);
    if (!isFilmCatalog(films)) {
      throw new Error('Invalid film catalog in mongodb_initial_stub.json');
    }
    return new MemoryRepository(films);
  }

  async listFilms() {
    return this.films.map(
      ({
        id,
        rating,
        director,
        tags,
        title,
        about,
        description,
        image,
        cover,
      }) => ({
        id,
        rating,
        director,
        tags,
        title,
        about,
        description,
        image,
        cover,
      }),
    );
  }

  async findFilm(id: string) {
    return this.films.find((film) => film.id === id) ?? null;
  }

  async saveOrder(order: OrderRecord) {
    const reservations: { session: StoredSession; place: string }[] = [];
    for (const ticket of order.tickets) {
      const film = this.films.find(({ id }) => id === ticket.film);
      const session = film?.schedule.find(({ id }) => id === ticket.session);
      const place = seatPlace(ticket);
      if (!session || session.taken.includes(place)) {
        return false;
      }
      reservations.push({ session, place });
    }

    for (const { session, place } of reservations) {
      session.taken.push(place);
    }
    this.orders.push(order);
    return true;
  }
}
