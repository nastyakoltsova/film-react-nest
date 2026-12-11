import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ListDto } from '../films/dto/films.dto';
import {
  AfishaRepository,
  seatKey,
  seatPlace,
} from '../repository/afisha.repository';
import { OrderDto, TicketDto } from './dto/order.dto';

@Injectable()
export class OrderService {
  constructor(private readonly repository: AfishaRepository) {}

  async create(order: OrderDto): Promise<ListDto<TicketDto>> {
    if (
      !order ||
      !Array.isArray(order.tickets) ||
      order.tickets.length === 0 ||
      (order.email !== undefined && typeof order.email !== 'string') ||
      (order.phone !== undefined && typeof order.phone !== 'string')
    ) {
      throw new BadRequestException({ error: 'Invalid order' });
    }

    const seats = new Set<string>();
    const items: TicketDto[] = [];
    for (const ticket of order.tickets) {
      if (
        !ticket ||
        typeof ticket.film !== 'string' ||
        typeof ticket.session !== 'string' ||
        !Number.isInteger(ticket.row) ||
        !Number.isInteger(ticket.seat) ||
        (ticket.daytime !== undefined &&
          (typeof ticket.daytime !== 'string' ||
            !Number.isFinite(Date.parse(ticket.daytime)))) ||
        (ticket.price !== undefined && !Number.isFinite(ticket.price))
      ) {
        throw new BadRequestException({ error: 'Invalid ticket' });
      }

      const { film, session, row, seat } = ticket;
      const record = await this.repository.findFilm(film);
      const screening = record?.schedule.find((entry) => entry.id === session);
      if (
        !screening ||
        row < 1 ||
        row > screening.rows ||
        seat < 1 ||
        seat > screening.seats
      ) {
        throw new BadRequestException({ error: 'Invalid session or seat' });
      }

      const place = seatPlace(ticket);
      const key = seatKey(film, session, place);
      if (seats.has(key) || screening.taken.includes(place)) {
        throw new BadRequestException({ error: 'Seat is already taken' });
      }

      seats.add(key);
      items.push({
        id: randomUUID(),
        film,
        session,
        row,
        seat,
        daytime: ticket.daytime ?? screening.daytime,
        price: ticket.price ?? screening.price,
      });
    }

    const saved = await this.repository.saveOrder({
      email: order.email,
      phone: order.phone,
      tickets: items,
      seatKeys: [...seats],
    });
    if (!saved) {
      throw new BadRequestException({ error: 'Seat is already taken' });
    }

    return { total: items.length, items };
  }
}
