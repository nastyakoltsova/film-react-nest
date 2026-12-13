import { Logger, OnModuleDestroy } from '@nestjs/common';
import { Connection, createConnection, mongo } from 'mongoose';
import { FilmDto } from '../films/dto/films.dto';
import {
  AfishaRepository,
  FilmRecord,
  OrderRecord,
  seatPlace,
} from './afisha.repository';
import { filmSchema, orderSchema } from './mongo.schemas';

class SeatUnavailable extends Error {}

export class MongoRepository
  extends AfishaRepository
  implements OnModuleDestroy
{
  private readonly logger = new Logger(MongoRepository.name);
  private readonly films = this.connection.model('Film', filmSchema);
  private readonly orders = this.connection.model('Order', orderSchema);

  private constructor(
    private readonly connection: Connection,
    private readonly supportsTransactions: boolean,
  ) {
    super();
  }

  static async create(url: string) {
    const connection = createConnection(url, {
      serverSelectionTimeoutMS: 5000,
    });
    try {
      await connection.asPromise();
      const topology: unknown = await connection.db
        ?.admin()
        .command({ hello: 1 });
      const supportsTransactions =
        typeof topology === 'object' &&
        topology !== null &&
        (('setName' in topology && typeof topology.setName === 'string') ||
          ('msg' in topology && topology.msg === 'isdbgrid'));

      const repository = new MongoRepository(connection, supportsTransactions);
      await Promise.all([repository.films.init(), repository.orders.init()]);
      await repository.restoreTakenSeats();
      return repository;
    } catch (error) {
      await connection.close();
      throw error;
    }
  }

  async listFilms(): Promise<FilmDto[]> {
    return this.films.find().select('-_id -schedule').lean<FilmDto[]>().exec();
  }

  async findFilm(id: string): Promise<FilmRecord | null> {
    const pending = await this.orders
      .find({ takenPersisted: { $ne: true }, 'tickets.film': id })
      .select('tickets')
      .lean()
      .exec();
    const film = await this.films.findOne({ id }).select('-_id').lean().exec();
    if (!film) return null;

    for (const order of pending) {
      for (const ticket of order.tickets) {
        if (ticket.film !== id) continue;
        const session = film.schedule.find(({ id }) => id === ticket.session);
        const place = seatPlace(ticket);
        if (session && !session.taken.includes(place)) {
          session.taken.push(place);
        }
      }
    }
    return film;
  }

  async saveOrder(order: OrderRecord) {
    try {
      if (!this.supportsTransactions) {
        return await this.saveStandaloneOrder(order);
      }

      await this.connection.transaction(async (session) => {
        for (const ticket of order.tickets) {
          const place = seatPlace(ticket);
          const result = await this.films.updateOne(
            {
              id: ticket.film,
              schedule: {
                $elemMatch: { id: ticket.session, taken: { $ne: place } },
              },
            },
            { $addToSet: { 'schedule.$.taken': place } },
            { session },
          );

          if (result.modifiedCount !== 1) {
            throw new SeatUnavailable();
          }
        }

        await this.orders.create([{ ...order, takenPersisted: true }], {
          session,
        });
      });
      return true;
    } catch (error) {
      if (
        error instanceof SeatUnavailable ||
        (error instanceof mongo.MongoServerError && error.code === 11000)
      ) {
        return false;
      }
      throw error;
    }
  }

  private async saveStandaloneOrder(order: OrderRecord): Promise<boolean> {
    for (const ticket of order.tickets) {
      const film = await this.findFilm(ticket.film);
      const session = film?.schedule.find(({ id }) => id === ticket.session);
      if (!session || session.taken.includes(seatPlace(ticket))) {
        return false;
      }
    }

    // The unique multikey index reserves every seat in one atomic insert.
    const stored = await this.orders.create({
      ...order,
      takenPersisted: false,
    });
    try {
      await this.persistTakenSeats(stored);
    } catch (error) {
      this.logger.error(
        'Could not persist taken seats for order ' + stored.id,
        error,
      );
    }
    return true;
  }

  private async restoreTakenSeats() {
    const oldOrders = this.orders
      .find({ takenPersisted: { $ne: true } })
      .lean()
      .cursor();
    for await (const order of oldOrders) {
      await this.persistTakenSeats(order);
    }
  }

  private async persistTakenSeats(
    order: OrderRecord & { _id: mongo.ObjectId },
  ) {
    for (const ticket of order.tickets) {
      await this.films.updateOne(
        { id: ticket.film, 'schedule.id': ticket.session },
        { $addToSet: { 'schedule.$.taken': seatPlace(ticket) } },
      );
    }
    await this.orders.updateOne({ _id: order._id }, { takenPersisted: true });
  }

  async onModuleDestroy() {
    await this.connection.close();
  }
}
