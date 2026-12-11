export class TicketRequestDto {
  declare film: string;
  declare session: string;
  declare row: number;
  declare seat: number;
  daytime?: string;
  price?: number;
}

export class OrderDto {
  email?: string;
  phone?: string;
  declare tickets: TicketRequestDto[];
}

export class TicketDto extends TicketRequestDto {
  declare id: string;
  declare daytime: string;
  declare price: number;
}
