import { describe, expect, it, jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { FilmsController } from './films.controller';
import { FilmsService } from './films.service';

describe('FilmsController', () => {
  it('delegates the catalog and schedule requests', async () => {
    const listResult = { total: 0, items: [] };
    const scheduleResult = { total: 0, items: [] };
    const films = {
      list: jest.fn().mockReturnValue(listResult),
      schedule: jest.fn().mockReturnValue(scheduleResult),
    };
    const module = await Test.createTestingModule({
      controllers: [FilmsController],
      providers: [{ provide: FilmsService, useValue: films }],
    }).compile();
    try {
      const controller = module.get(FilmsController);
      expect(await controller.list()).toBe(listResult);
      expect(films.list).toHaveBeenCalledTimes(1);
      expect(await controller.schedule('film-id')).toBe(scheduleResult);
      expect(films.schedule).toHaveBeenCalledWith('film-id');
    } finally {
      await module.close();
    }
  });
});
