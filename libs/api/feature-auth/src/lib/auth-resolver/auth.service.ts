import {
  Injectable,
  NotFoundException,
  UnauthorizedException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '@quest-app/api-data-access-prisma';
import { User } from '@quest-app/api-data-access-prisma/gql';
import { JwtPayload } from '@quest-app/api-util-authz';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  async login(
    email: string,
    password: string
  ): Promise<{ accessToken: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { credentials: true }
    });

    if (!user?.credentials?.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await bcrypt.compare(password, user.credentials.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role
    };

    return { accessToken: await this.jwt.signAsync(payload) };
  }

  async me(userId: string): Promise<User | null> {
    return await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, userName: true, email: true, role: true }
    });
  }

  async changeMyPassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> {
    const creds = await this.prisma.userCredentials.findUnique({
      where: { userId: userId },
      select: { passwordHash: true }
    });

    if (!creds) throw new NotFoundException('Credentials not found');

    const ok = await bcrypt.compare(currentPassword, creds.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid current password');

    const newHash = await bcrypt.hash(newPassword, 10);

    await this.prisma.userCredentials.update({
      where: { userId: userId },
      data: { passwordHash: newHash }
    });

    return true;
  }
}
