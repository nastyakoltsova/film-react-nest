import { describe, expect, it, jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

describe('OrderController', () => {
  it('passes the order to the service and propagates its result or error', async () => {
    const ticket = { film: 'film-id', session: 'session-id', row: 1, seat: 2 };
    const order = { tickets: [ticket] };
    const result = {
      total: 1,
      items: [
        {
          ...ticket,
          id: 'ticket-id',
          daytime: '2024-06-28T10:00:53+03:00',
          price: 350,
        },
      ],
    };
    const create = jest.fn<OrderService['create']>();
    const module = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [{ provide: OrderService, useValue: { create } }],
    }).compile();
    try {
      const controller = module.get(OrderController);
      create.mockResolvedValueOnce(result);
      await expect(controller.create(order)).resolves.toBe(result);
      expect(create).toHaveBeenCalledWith(order);

      const error = new BadRequestException('Seat already booked');
      create.mockRejectedValueOnce(error);
      await expect(controller.create(order)).rejects.toBe(error);
    } finally {
      await module.close();
    }
  });
});
