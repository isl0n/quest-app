import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { PrismaService } from '@quest-app/api-data-access-prisma';

describe('HealthController', () => {
  let controller: HealthController;
  let prisma: { $queryRaw: jest.Mock };

  beforeEach(async () => {
    prisma = {
      $queryRaw: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should check db and return ok status', async () => {
    prisma.$queryRaw.mockResolvedValueOnce([{ value: 1 }]);

    await expect(controller.health()).resolves.toEqual({ status: 'ok' });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('should throw when db check fails', async () => {
    prisma.$queryRaw.mockRejectedValueOnce(new Error('db down'));

    await expect(controller.health()).rejects.toThrow('db down');
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });
});
