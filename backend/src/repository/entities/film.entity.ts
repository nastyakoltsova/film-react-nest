import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { FilmDto } from '../../films/dto/films.dto';
import { Schedule } from './schedule.entity';

@Entity('films')
export class Film implements FilmDto {
  @PrimaryColumn('uuid')
  declare id: string;

  @Column('double precision')
  declare rating: number;

  @Column('varchar')
  declare director: string;

  @Column('simple-array')
  declare tags: string[];

  @Column('varchar')
  declare image: string;

  @Column('varchar')
  declare cover: string;

  @Column('varchar')
  declare title: string;

  @Column('varchar')
  declare about: string;

  @Column('varchar')
  declare description: string;

  @OneToMany(() => Schedule, (schedule) => schedule.film)
  declare schedule: Schedule[];
}
