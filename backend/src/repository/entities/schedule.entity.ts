import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { OrderRecord, StoredSession } from '../afisha.repository';
import { Film } from './film.entity';

type SessionBooking = Omit<OrderRecord, 'seatKeys'> & { orderId: string };

@Entity('schedules')
export class Schedule implements StoredSession {
  @PrimaryColumn('uuid')
  declare id: string;

  @Column('varchar')
  declare daytime: string;

  @Column('integer')
  declare hall: number;

  @Column('integer')
  declare rows: number;

  @Column('integer')
  declare seats: number;

  @Column('double precision')
  declare price: number;

  @Column('simple-array')
  declare taken: string[];

  @Column('jsonb', { select: false, default: () => "'[]'::jsonb" })
  declare bookings: SessionBooking[];

  @Column('uuid')
  declare filmId: string;

  @ManyToOne(() => Film, (film) => film.schedule, { nullable: false })
  @JoinColumn({ name: 'filmId' })
  declare film: Film;
}
