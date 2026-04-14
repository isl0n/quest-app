import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '@quest-app/api-data-access-prisma';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async health() {
    // проверка БД
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
