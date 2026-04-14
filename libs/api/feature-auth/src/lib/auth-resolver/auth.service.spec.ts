import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '@quest-app/api-data-access-prisma';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
    };
    userCredentials: {
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };
  let jwt: { signAsync: jest.Mock };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn()
      },
      userCredentials: {
        findUnique: jest.fn(),
        update: jest.fn()
      }
    };
    jwt = {
      signAsync: jest.fn()
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt }
      ]
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw UnauthorizedException when user is not found', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.login('a@b.com', 'password')).rejects.toThrow(
      'Invalid credentials'
    );
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'a@b.com' },
      include: { credentials: true }
    });
  });

  it('should throw UnauthorizedException when password hash is missing', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      role: 'USER',
      credentials: null
    });

    await expect(service.login('a@b.com', 'password')).rejects.toThrow(
      UnauthorizedException
    );
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('should throw UnauthorizedException when password is invalid', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      role: 'USER',
      credentials: { passwordHash: 'hash' }
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

    await expect(service.login('a@b.com', 'bad-password')).rejects.toThrow(
      UnauthorizedException
    );
    expect(bcrypt.compare).toHaveBeenCalledWith('bad-password', 'hash');
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('should return access token for valid credentials', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      role: 'USER',
      credentials: { passwordHash: 'hash' }
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
    jwt.signAsync.mockResolvedValue('token');

    await expect(service.login('a@b.com', 'good-password')).resolves.toEqual({
      accessToken: 'token'
    });
    expect(bcrypt.compare).toHaveBeenCalledWith('good-password', 'hash');
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 'u1',
      email: 'a@b.com',
      role: 'USER'
    });
  });

  it('should propagate jwt signing failures after successful credential check', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      role: 'USER',
      credentials: { passwordHash: 'hash' }
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
    jwt.signAsync.mockRejectedValue(new Error('jwt sign failed'));

    await expect(service.login('a@b.com', 'good-password')).rejects.toThrow(
      'jwt sign failed'
    );
    expect(bcrypt.compare).toHaveBeenCalledWith('good-password', 'hash');
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 'u1',
      email: 'a@b.com',
      role: 'USER'
    });
  });

  it('should return current user by id in me()', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      userName: 'user1',
      email: 'a@b.com',
      role: 'USER'
    });

    await expect(service.me('u1')).resolves.toEqual({
      id: 'u1',
      userName: 'user1',
      email: 'a@b.com',
      role: 'USER'
    });
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
      select: { id: true, userName: true, email: true, role: true }
    });
  });

  it('should return null in me() when user does not exist', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.me('missing-user')).resolves.toBeNull();
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'missing-user' },
      select: { id: true, userName: true, email: true, role: true }
    });
  });

  it('should throw error in changeMyPassword when credentials are not found', async () => {
    prisma.userCredentials.findUnique.mockResolvedValue(null);

    await expect(
      service.changeMyPassword('u1', 'current', 'new-password')
    ).rejects.toThrow(NotFoundException);
    expect(prisma.userCredentials.update).not.toHaveBeenCalled();
  });

  it('should throw error in changeMyPassword when current password is invalid', async () => {
    prisma.userCredentials.findUnique.mockResolvedValue({
      passwordHash: 'hash'
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

    await expect(
      service.changeMyPassword('u1', 'bad-current', 'new-password')
    ).rejects.toThrow(UnauthorizedException);
    expect(bcrypt.compare).toHaveBeenCalledWith('bad-current', 'hash');
    expect(prisma.userCredentials.update).not.toHaveBeenCalled();
  });

  it('should update password and return true in changeMyPassword for valid current password', async () => {
    prisma.userCredentials.findUnique.mockResolvedValue({
      passwordHash: 'old-hash'
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('new-hash' as never);
    prisma.userCredentials.update.mockResolvedValue({});

    await expect(
      service.changeMyPassword('u1', 'current-password', 'new-password')
    ).resolves.toBe(true);
    expect(bcrypt.compare).toHaveBeenCalledWith('current-password', 'old-hash');
    expect(bcrypt.hash).toHaveBeenCalledWith('new-password', 10);
    expect(prisma.userCredentials.findUnique).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      select: { passwordHash: true }
    });
    expect(prisma.userCredentials.update).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      data: { passwordHash: 'new-hash' }
    });
  });

  it('should propagate password hashing failures in changeMyPassword', async () => {
    prisma.userCredentials.findUnique.mockResolvedValue({
      passwordHash: 'old-hash'
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
    jest
      .spyOn(bcrypt, 'hash')
      .mockRejectedValue(new Error('hash failed') as never);

    await expect(
      service.changeMyPassword('u1', 'current-password', 'new-password')
    ).rejects.toThrow('hash failed');
    expect(prisma.userCredentials.update).not.toHaveBeenCalled();
  });

  it('should propagate credentials update failures in changeMyPassword', async () => {
    prisma.userCredentials.findUnique.mockResolvedValue({
      passwordHash: 'old-hash'
    });
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('new-hash' as never);
    prisma.userCredentials.update.mockRejectedValue(new Error('update failed'));

    await expect(
      service.changeMyPassword('u1', 'current-password', 'new-password')
    ).rejects.toThrow('update failed');
    expect(prisma.userCredentials.update).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      data: { passwordHash: 'new-hash' }
    });
  });
});
