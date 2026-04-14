import { PrismaService } from './prisma.service';
import { PrismaPg } from '@prisma/adapter-pg';

const mockConnect = jest.fn();
const mockDisconnect = jest.fn();
const mockPrismaClientConstructor = jest.fn();

jest.mock('@quest-app/shared-env', () => ({
  env: {
    DATABASE_URL: 'postgresql://test-user:test-pass@localhost:5432/test-db',
  },
}));

jest.mock('@prisma/adapter-pg', () => ({
  PrismaPg: jest.fn().mockImplementation((options) => ({
    options,
    adapterType: 'prisma-pg',
  })),
}));

jest.mock('./prisma-client', () => ({
  PrismaClient: class {
    constructor(options: unknown) {
      mockPrismaClientConstructor(options);
    }

    $connect = mockConnect;
    $disconnect = mockDisconnect;
  },
}));

describe('PrismaService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create adapter and pass adapter to PrismaClient', () => {
    const service = new PrismaService();

    expect(service).toBeDefined();
    expect(PrismaPg).toHaveBeenCalledWith({
      connectionString: 'postgresql://test-user:test-pass@localhost:5432/test-db',
    });
    expect(mockPrismaClientConstructor).toHaveBeenCalledWith({
      adapter: (PrismaPg as unknown as jest.Mock).mock.results[0].value,
    });
  });

  it('should call $connect on module init', async () => {
    const service = new PrismaService();

    await service.onModuleInit();

    expect(mockConnect).toHaveBeenCalledTimes(1);
  });

  it('should call $disconnect on module destroy', async () => {
    const service = new PrismaService();

    await service.onModuleDestroy();

    expect(mockDisconnect).toHaveBeenCalledTimes(1);
  });
});
