import { FilmDto, ScheduleDto } from '../films/dto/films.dto';
import { OrderDto, TicketDto, TicketRequestDto } from '../order/dto/order.dto';

export type StoredSession = Omit<ScheduleDto, 'hall'> & {
  hall: string | number;
};

export interface FilmRecord extends FilmDto {
  schedule: StoredSession[];
}

export interface OrderRecord extends Omit<OrderDto, 'tickets'> {
  tickets: TicketDto[];
  seatKeys: string[];
}

export const seatPlace = ({ row, seat }: TicketRequestDto) => `${row}:${seat}`;

export const seatKey = (film: string, session: string, place: string) =>
  JSON.stringify([film, session, place]);

export abstract class AfishaRepository {
  abstract listFilms(): Promise<FilmDto[]>;
  abstract findFilm(id: string): Promise<FilmRecord | null>;
  abstract saveOrder(order: OrderRecord): Promise<boolean>;
}
