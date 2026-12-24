import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { FilmDto } from '../films/dto/films.dto';
import {
  AfishaRepository,
  FilmRecord,
  OrderRecord,
  seatPlace,
} from './afisha.repository';
import { Film } from './entities/film.entity';
import { Schedule } from './entities/schedule.entity';

const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

@Injectable()
export class PostgresRepository extends AfishaRepository {
  constructor(
    @InjectRepository(Film) private readonly films: Repository<Film>,
    private readonly dataSource: DataSource,
  ) {
    super();
  }

  async listFilms(): Promise<FilmDto[]> {
    return this.films.find({ order: { id: 'ASC' } });
  }

  async findFilm(id: string): Promise<FilmRecord | null> {
    if (!uuidPattern.test(id)) return null;

    const film = await this.films.findOne({
      where: { id },
      relations: { schedule: true },
      order: { schedule: { daytime: 'ASC', id: 'ASC' } },
    });
    if (!film) return null;

    return {
      ...film,
      schedule: film.schedule.map(
        ({ id, daytime, hall, rows, seats, price, taken }) => ({
          id,
          daytime,
          hall,
          rows,
          seats,
          price,
          taken,
        }),
      ),
    };
  }

  async saveOrder(order: OrderRecord): Promise<boolean> {
    const ticketsBySession = new Map<string, OrderRecord['tickets']>();
    for (const ticket of order.tickets) {
      if (!uuidPattern.test(ticket.session)) return false;
      const tickets = ticketsBySession.get(ticket.session);
      if (tickets) {
        tickets.push(ticket);
      } else {
        ticketsBySession.set(ticket.session, [ticket]);
      }
    }
    if (ticketsBySession.size === 0) return false;

    return this.dataSource.transaction(async (manager) => {
      const schedules = manager.getRepository(Schedule);
      const sessions = await schedules
        .createQueryBuilder('schedule')
        .addSelect('schedule.bookings')
        .where('schedule.id IN (:...ids)', {
          ids: [...ticketsBySession.keys()],
        })
        .orderBy('schedule.id', 'ASC')
        .setLock('pessimistic_write')
        .getMany();
      if (sessions.length !== ticketsBySession.size) return false;

      for (const session of sessions) {
        const tickets = ticketsBySession.get(session.id);
        if (!tickets) return false;

        for (const ticket of tickets) {
          const place = seatPlace(ticket);
          if (session.filmId !== ticket.film || session.taken.includes(place)) {
            return false;
          }
          session.taken.push(place);
        }

        session.bookings.push({
          orderId: order.tickets[0].id,
          email: order.email,
          phone: order.phone,
          tickets,
        });
      }

      await schedules.save(sessions);
      return true;
    });
  }
}
