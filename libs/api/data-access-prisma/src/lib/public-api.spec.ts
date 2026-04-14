import * as publicApi from '../index';

describe('api-data-access-prisma public api', () => {
  it('should expose prisma module, service, and token', () => {
    expect(publicApi.PrismaModule).toBeDefined();
    expect(publicApi.PrismaService).toBeDefined();
    expect(publicApi.PRISMA).toBeDefined();
  });
});
