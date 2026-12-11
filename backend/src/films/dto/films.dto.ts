export class FilmDto {
  declare id: string;
  declare rating: number;
  declare director: string;
  declare tags: string[];
  declare title: string;
  declare about: string;
  declare description: string;
  declare image: string;
  declare cover: string;
}

export class ScheduleDto {
  declare id: string;
  declare daytime: string;
  declare hall: string;
  declare rows: number;
  declare seats: number;
  declare price: number;
  declare taken: string[];
}

export class ListDto<T> {
  declare total: number;
  declare items: T[];
}
