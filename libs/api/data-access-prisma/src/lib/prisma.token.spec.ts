import { PRISMA } from './prisma.token';

describe('PRISMA token', () => {
  it('keeps a stable symbol identity for backend provider wiring', () => {
    expect(typeof PRISMA).toBe('symbol');
    expect(PRISMA).toBe(PRISMA);
    expect(String(PRISMA)).toBe('Symbol(PRISMA)');
  });
});
