import { Schema } from 'mongoose';
import { FilmRecord, OrderRecord, StoredSession } from './afisha.repository';
import { TicketDto } from '../order/dto/order.dto';

const sessionSchema = new Schema<StoredSession>(
  {
    id: { type: String, required: true },
    daytime: { type: String, required: true },
    hall: { type: String, required: true },
    rows: { type: Number, required: true },
    seats: { type: Number, required: true },
    price: { type: Number, required: true },
    taken: [String],
  },
  { _id: false },
);

export const filmSchema = new Schema<FilmRecord>(
  {
    id: { type: String, required: true },
    rating: Number,
    director: String,
    tags: [String],
    title: String,
    about: String,
    description: String,
    image: String,
    cover: String,
    schedule: [sessionSchema],
  },
  { collection: 'films', versionKey: false },
);

const ticketSchema = new Schema<TicketDto>(
  {
    id: { type: String, required: true },
    film: { type: String, required: true },
    session: { type: String, required: true },
    row: { type: Number, required: true },
    seat: { type: Number, required: true },
    daytime: { type: String, required: true },
    price: { type: Number, required: true },
  },
  { _id: false },
);

export interface MongoOrder extends OrderRecord {
  takenPersisted?: boolean;
}

export const orderSchema = new Schema<MongoOrder>(
  {
    email: String,
    phone: String,
    tickets: [ticketSchema],
    seatKeys: [String],
    takenPersisted: Boolean,
  },
  { collection: 'orders', versionKey: false },
);
orderSchema.index({ seatKeys: 1 }, { unique: true });
orderSchema.index({ 'tickets.film': 1 });
