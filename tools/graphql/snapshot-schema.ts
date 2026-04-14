import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  buildClientSchema,
  getIntrospectionQuery,
  IntrospectionQuery,
  printSchema,
} from 'graphql';

type CliArgs = {
  endpoint: string;
  out: string;
};

function parseArgs(argv: string[]): CliArgs {
  const out: CliArgs = {
    endpoint: 'http://localhost:3000/api/graphql',
    out: 'libs/web/data-access-gql/schema.graphql',
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--endpoint' && argv[i + 1]) {
      out.endpoint = argv[i + 1];
      i++;
      continue;
    }
    if (a === '--out' && argv[i + 1]) {
      out.out = argv[i + 1];
      i++;
      continue;
    }
  }

  return out;
}

async function main() {
  const { endpoint, out } = parseArgs(process.argv.slice(2));
  const outPath = resolve(process.cwd(), out);

  const query = getIntrospectionQuery({ descriptions: true });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(
      `Introspection request failed: ${res.status} ${res.statusText}\n${text}`,
    );
  }

  const json = (await res.json()) as {
    data?: IntrospectionQuery;
    errors?: Array<{ message: string }>;
  };

  if (json.errors?.length) {
    throw new Error(
      `Introspection returned errors:\n${json.errors
        .map((e) => `- ${e.message}`)
        .join('\n')}`,
    );
  }

  if (!json.data) {
    throw new Error('Introspection returned no data');
  }

  const schema = buildClientSchema(json.data);
  const printed = printSchema(schema);

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, printed, 'utf8');

  // eslint-disable-next-line no-console
  console.log(`Schema snapshot saved to: ${out}`);
  // eslint-disable-next-line no-console
  console.log(`Endpoint: ${endpoint}`);
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
