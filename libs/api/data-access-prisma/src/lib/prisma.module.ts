import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { PRISMA } from './prisma.token';

@Module({
  controllers: [],
  providers: [PrismaService, { provide: PRISMA, useExisting: PrismaService }],
  exports: [PrismaService, PRISMA],
})
export class PrismaModule {}
