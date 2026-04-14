
describe('env module', () => {
  const originalEnv = process.env;

  const loadModule = () =>
    require('./env') as typeof import('./env');

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('parses and returns env with provided values', () => {
    process.env['DATABASE_URL'] = 'postgres://localhost:5432/db';
    process.env['JWT_SECRET'] = 'secret';
    process.env['API_PORT'] = '4000';
    process.env['POSTGRES_PORT'] = '5432';
    process.env['PRISMA_STUDIO_PORT'] = '5555';

    const { env } = loadModule();

    expect(env.API_PORT).toBe(4000);
    expect(env.POSTGRES_PORT).toBe(5432);
    expect(env.PRISMA_STUDIO_PORT).toBe(5555);
  });

  it('applies defaults for omitted fields', () => {
    const { envSchema } = loadModule();

    const result = envSchema.safeParse({
      DATABASE_URL: 'postgres://localhost:5432/db',
      JWT_SECRET: 'secret',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.NODE_ENV).toBe('development');
      expect(result.data.API_PORT).toBe(3000);
      expect(result.data.API_PREFIX).toBe('api');
      expect(result.data.JWT_ISSUER).toBe('quest-app.dev');
      expect(result.data.JWT_ALGORITHM).toBe('HS256');
      expect(result.data.JWT_EXPIRESIN).toBe('5D');
      expect(result.data.AUTH_RATE_LIMIT_TTL).toBe(60_000);
      expect(result.data.AUTH_RATE_LIMIT_GLOBAL).toBe(200);
      expect(result.data.AUTH_RATE_LIMIT_LOGIN).toBe(10);
      expect(result.data.OUT_LIMIT).toBe(100);
      expect(result.data.OUT_MY_TOTAL_RESULTS_LIMIT).toBe(20);
      expect(result.data.DATABASE_URL_DOCKER).toBeUndefined();
      expect(result.data.POSTGRES_DB).toBeUndefined();
      expect(result.data.POSTGRES_USER).toBeUndefined();
      expect(result.data.POSTGRES_PASSWORD).toBeUndefined();
      expect(result.data.POSTGRES_PORT).toBeUndefined();
      expect(result.data.PRISMA_STUDIO_PORT).toBeUndefined();
    }
  });

  it('coerces numeric values and accepts non-default enum values', () => {
    const { envSchema } = loadModule();

    const result = envSchema.safeParse({
      DATABASE_URL: 'postgres://localhost:5432/db',
      JWT_SECRET: 'secret',
      NODE_ENV: 'test',
      API_PORT: '4000',
      POSTGRES_PORT: '5432',
      PRISMA_STUDIO_PORT: '5555',
      DATABASE_URL_DOCKER: 'postgres://docker:5432/db',
      POSTGRES_DB: 'quest',
      POSTGRES_USER: 'postgres',
      POSTGRES_PASSWORD: 'postgres',
      JWT_ALGORITHM: 'HS512',
      AUTH_RATE_LIMIT_TTL: '120000',
      AUTH_RATE_LIMIT_GLOBAL: '500',
      AUTH_RATE_LIMIT_LOGIN: '25',
      OUT_LIMIT: '150',
      OUT_MY_TOTAL_RESULTS_LIMIT: '30',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.NODE_ENV).toBe('test');
      expect(result.data.API_PORT).toBe(4000);
      expect(result.data.POSTGRES_PORT).toBe(5432);
      expect(result.data.PRISMA_STUDIO_PORT).toBe(5555);
      expect(result.data.DATABASE_URL_DOCKER).toBe('postgres://docker:5432/db');
      expect(result.data.POSTGRES_DB).toBe('quest');
      expect(result.data.POSTGRES_USER).toBe('postgres');
      expect(result.data.POSTGRES_PASSWORD).toBe('postgres');
      expect(result.data.JWT_ALGORITHM).toBe('HS512');
      expect(result.data.AUTH_RATE_LIMIT_TTL).toBe(120000);
      expect(result.data.AUTH_RATE_LIMIT_GLOBAL).toBe(500);
      expect(result.data.AUTH_RATE_LIMIT_LOGIN).toBe(25);
      expect(result.data.OUT_LIMIT).toBe(150);
      expect(result.data.OUT_MY_TOTAL_RESULTS_LIMIT).toBe(30);
    }
  });

  it('logs error and throws when env is invalid', () => {
    process.env['DATABASE_URL'] = '';
    process.env['JWT_SECRET'] = '';

    const errorSpy = jest.spyOn(console, 'error').mockImplementation();

    expect(() => loadModule()).toThrow('Invalid environment variables');
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0]?.[0]).toBe('Invalid environment variables:');
    expect(JSON.stringify(errorSpy.mock.calls[0]?.[1])).toContain('DATABASE_URL');
    expect(JSON.stringify(errorSpy.mock.calls[0]?.[1])).toContain('JWT_SECRET');

    errorSpy.mockRestore();
  });

  it('exposes envSchema validation rules', () => {
    process.env['DATABASE_URL'] = 'postgres://localhost:5432/db';
    process.env['JWT_SECRET'] = 'secret';
    const { envSchema } = loadModule();

    const result = envSchema.safeParse({
      DATABASE_URL: 'postgres://localhost:5432/db',
      JWT_SECRET: 'secret',
      API_PORT: '0',
    });

    expect(result.success).toBe(false);
  });

  it('rejects invalid JWT algorithm', () => {
    process.env['DATABASE_URL'] = 'postgres://localhost:5432/db';
    process.env['JWT_SECRET'] = 'secret';
    const { envSchema } = loadModule();

    const result = envSchema.safeParse({
      DATABASE_URL: 'postgres://localhost:5432/db',
      JWT_SECRET: 'secret',
      JWT_ALGORITHM: 'RS256',
    });

    expect(result.success).toBe(false);
  });

  it('rejects invalid NODE_ENV', () => {
    process.env['DATABASE_URL'] = 'postgres://localhost:5432/db';
    process.env['JWT_SECRET'] = 'secret';
    const { envSchema } = loadModule();

    const result = envSchema.safeParse({
      DATABASE_URL: 'postgres://localhost:5432/db',
      JWT_SECRET: 'secret',
      NODE_ENV: 'staging',
    });

    expect(result.success).toBe(false);
  });

  it('rejects OUT_MY_TOTAL_RESULTS_LIMIT above max', () => {
    process.env['DATABASE_URL'] = 'postgres://localhost:5432/db';
    process.env['JWT_SECRET'] = 'secret';
    const { envSchema } = loadModule();

    const result = envSchema.safeParse({
      DATABASE_URL: 'postgres://localhost:5432/db',
      JWT_SECRET: 'secret',
      OUT_MY_TOTAL_RESULTS_LIMIT: '31',
    });

    expect(result.success).toBe(false);
  });
});
