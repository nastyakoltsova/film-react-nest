import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request = require('supertest');
import { AppModule } from '../src/app.module';
import { APP_CONFIG } from '../src/app.config.provider';

describe('Afisha (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(APP_CONFIG)
      .useValue({ database: { driver: 'memory' } })
      .compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/afisha');
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    await app?.close();
  });

  it('reserves seats atomically and exposes them in the schedule', async () => {
    const api = request(app.getHttpServer());
    const { body: films } = await api.get('/api/afisha/films/').expect(200);
    const film = films.items[0];
    const url = `/api/afisha/films/${film.id}/schedule`;
    const { body: schedule } = await api.get(url).expect(200);
    const session = schedule.items[0];
    const ticket = { film: film.id, session: session.id, row: 1, seat: 1 };
    const second = { ...ticket, seat: 2 };

    await api
      .post('/api/afisha/order')
      .send({ tickets: [ticket, ticket] })
      .expect(400);
    const responses = await Promise.all([
      api.post('/api/afisha/order').send({ tickets: [ticket, second] }),
      api.post('/api/afisha/order').send({ tickets: [ticket, second] }),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 400,
    ]);
    const confirmation = responses.find((response) => response.status === 200);
    expect(confirmation?.body).toMatchObject({
      total: 2,
      items: [ticket, second],
    });
    expect(confirmation?.body.items[0].id).toEqual(expect.any(String));

    const { body: updated } = await api.get(url).expect(200);
    expect(updated.items[0].taken).toEqual(
      expect.arrayContaining(['1:1', '1:2']),
    );
  });
});
