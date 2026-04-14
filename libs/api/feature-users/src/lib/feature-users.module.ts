import { Module } from '@nestjs/common';
import { PrismaModule } from '@quest-app/api-data-access-prisma';
import { UserResolver } from './user-resolver/user.resolver';
import { UserCountLoader } from './user-resolver/user-count.loader';
import { UserService } from './user-service/user.service';

@Module({
  imports: [PrismaModule],
  providers: [UserService, UserCountLoader, UserResolver],
})
export class FeatureUsersModule {}
