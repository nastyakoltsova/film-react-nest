import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  AfishaRepository,
  FilmRecord,
  OrderRecord,
  StoredSession,
  seatPlace,
} from './afisha.repository';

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
    return new MemoryRepository(JSON.parse(data));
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
