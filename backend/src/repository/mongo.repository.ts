import { OnModuleDestroy } from '@nestjs/common';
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
  private readonly films = this.connection.model('Film', filmSchema);
  private readonly orders = this.connection.model('Order', orderSchema);

  private constructor(private readonly connection: Connection) {
    super();
  }

  static async create(url: string) {
    const connection = createConnection(url, {
      serverSelectionTimeoutMS: 5000,
    });
    try {
      await connection.asPromise();
      const topology = await connection.db?.admin().command({ hello: 1 });
      if (!topology?.setName && topology?.msg !== 'isdbgrid') {
        throw new Error(
          'MongoDB bookings require a replica set or sharded cluster',
        );
      }

      const repository = new MongoRepository(connection);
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
    return this.films.findOne({ id }).select('-_id').lean().exec();
  }

  async saveOrder(order: OrderRecord) {
    try {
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

  private async restoreTakenSeats() {
    // Orders saved before taken was persisted already hold unique seat keys.
    const oldOrders = this.orders
      .find({ takenPersisted: { $exists: false } })
      .lean()
      .cursor();
    for await (const order of oldOrders) {
      for (const ticket of order.tickets) {
        await this.films.updateOne(
          { id: ticket.film, 'schedule.id': ticket.session },
          { $addToSet: { 'schedule.$.taken': seatPlace(ticket) } },
        );
      }
      await this.orders.updateOne({ _id: order._id }, { takenPersisted: true });
    }
  }

  async onModuleDestroy() {
    await this.connection.close();
  }
}
