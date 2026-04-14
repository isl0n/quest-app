const { spawnSync } = require('node:child_process');

const API_PROJECTS = [
  'api',
  'api-data-access-prisma',
  'api-feature-auth',
  'api-feature-config',
  'api-feature-quests',
  'api-feature-results',
  'api-feature-users',
  'api-util-authz',
  'shared-env',
];

const WEB_PROJECTS = [
  'web',
  'web-data-access-auth',
  'web-data-access-gql',
  'web-feature-admin',
  'web-feature-auth',
  'web-feature-quests',
  'web-ui',
  'web-util-auth',
];

const E2E_PROJECTS = ['api-e2e', 'web-e2e'];

const PROJECT_GROUPS = {
  api: API_PROJECTS,
  e2e: E2E_PROJECTS,
  unit: [...WEB_PROJECTS, ...API_PROJECTS],
  web: WEB_PROJECTS,
};

function printUsage() {
  console.error(
    [
      'Usage: node tools/scripts/nx-group-runner.cjs <target> <group> [nx args...]',
      '',
      `Available groups: ${Object.keys(PROJECT_GROUPS).join(', ')}`,
    ].join('\n'),
  );
}

const [target, group, ...extraArgs] = process.argv.slice(2);

if (!target || !group) {
  printUsage();
  process.exit(1);
}

const projects = PROJECT_GROUPS[group];

if (!projects) {
  console.error(`Unknown project group "${group}".`);
  printUsage();
  process.exit(1);
}

const nxCliPath = require.resolve('nx/bin/nx.js');
const nxArgs = [
  nxCliPath,
  'run-many',
  `--target=${target}`,
  `--projects=${projects.join(',')}`,
  ...extraArgs,
];

const result = spawnSync(process.execPath, nxArgs, {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit',
});

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
