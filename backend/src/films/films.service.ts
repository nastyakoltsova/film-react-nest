import { Injectable, NotFoundException } from '@nestjs/common';
import { AfishaRepository } from '../repository/afisha.repository';
import { FilmDto, ListDto, ScheduleDto } from './dto/films.dto';

@Injectable()
export class FilmsService {
  constructor(private readonly repository: AfishaRepository) {}

  async list(): Promise<ListDto<FilmDto>> {
    const items = await this.repository.listFilms();
    return { total: items.length, items };
  }

  async schedule(id: string): Promise<ListDto<ScheduleDto>> {
    const film = await this.repository.findFilm(id);
    if (!film) {
      throw new NotFoundException({ error: 'Film not found' });
    }

    const items = film.schedule.map((session) => ({
      ...session,
      hall: String(session.hall),
    }));

    return { total: items.length, items };
  }
}
