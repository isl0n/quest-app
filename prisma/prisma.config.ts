import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

//TODO: разобраться с командой из package.json "prisma:prisma-studio"

export default defineConfig({
  schema: 'schema.prisma',

  migrations: {
    path: 'migrations',
    seed: 'npx tsx tools/scripts/seed.ts',
  },

  datasource: {
    url: env('DATABASE_URL'),
  },
});
