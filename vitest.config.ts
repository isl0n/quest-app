import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { constructorParametersDownlevelTransform } from '@angular/compiler-cli/private/tooling';
import ts from 'typescript';
import { defineConfig, defineProject } from 'vitest/config';

type TsConfigPaths = {
  compilerOptions?: {
    paths?: Record<string, string[]>;
  };
};

const workspaceRoot = dirname(fileURLToPath(import.meta.url));
const frontendSourceRoots = [
  resolve(workspaceRoot, 'apps/web/src').replace(/\\/g, '/'),
  resolve(workspaceRoot, 'libs/web').replace(/\\/g, '/'),
];
const frontendTsConfigPath = resolve(workspaceRoot, 'apps/web/tsconfig.spec.json');

function listFrontendTypeScriptFiles() {
  return frontendSourceRoots.flatMap((sourceRoot) =>
    ts
      .sys
      .readDirectory(sourceRoot, ['.ts'], undefined, ['**/*.ts'])
      .filter((filePath) => !filePath.endsWith('.d.ts'))
  );
}

function mayNeedAngularJitTransform(code: string) {
  return (
    code.includes('@Component(') ||
    code.includes('@Directive(') ||
    code.includes('@Pipe(') ||
    code.includes('@Injectable(') ||
    code.includes('@NgModule(') ||
    code.includes('input(') ||
    code.includes('input.required(') ||
    code.includes('model(') ||
    code.includes('viewChild(') ||
    code.includes('contentChild(')
  );
}

function loadTypeScriptCompilerOptions(tsConfigPath: string) {
  const configFile = ts.readConfigFile(tsConfigPath, ts.sys.readFile);

  if (configFile.error) {
    throw new Error(
      ts.formatDiagnosticsWithColorAndContext([configFile.error], {
        getCanonicalFileName: (fileName) => fileName,
        getCurrentDirectory: () => workspaceRoot,
        getNewLine: () => '\n',
      })
    );
  }

  const parsedConfig = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    dirname(tsConfigPath),
    undefined,
    tsConfigPath
  );

  if (parsedConfig.errors.length > 0) {
    throw new Error(
      ts.formatDiagnosticsWithColorAndContext(parsedConfig.errors, {
        getCanonicalFileName: (fileName) => fileName,
        getCurrentDirectory: () => workspaceRoot,
        getNewLine: () => '\n',
      })
    );
  }

  return parsedConfig.options;
}

function loadTsConfigAliases() {
  const tsConfig = JSON.parse(
    readFileSync(resolve(workspaceRoot, 'tsconfig.base.json'), 'utf-8')
  ) as TsConfigPaths;

  return Object.fromEntries(
    Object.entries(tsConfig.compilerOptions?.paths ?? {}).map(
      ([alias, targets]) => [alias, resolve(workspaceRoot, targets[0])]
    )
  );
}

function applyAngularJitTransform(tsConfigPath: string) {
  const compilerOptions = loadTypeScriptCompilerOptions(tsConfigPath);
  const frontendProgram = ts.createProgram(
    listFrontendTypeScriptFiles(),
    compilerOptions
  );

  return {
    name: 'quest-app:angular-jit-transform',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      const cleanId = id.split('?')[0].replace(/\\/g, '/');

      if (
        !cleanId.endsWith('.ts') ||
        cleanId.includes('/node_modules/') ||
        !frontendSourceRoots.some((root) => cleanId.startsWith(root)) ||
        !mayNeedAngularJitTransform(code)
      ) {
        return undefined;
      }

      const transformed = ts.transpileModule(code, {
        compilerOptions: {
          ...compilerOptions,
          module: ts.ModuleKind.ESNext,
          sourceMap: true,
          inlineSources: true,
        },
        fileName: cleanId,
        transformers: {
          before: [constructorParametersDownlevelTransform(frontendProgram)]
        },
      });

      return {
        code: transformed.outputText,
        map: transformed.sourceMapText
          ? JSON.parse(transformed.sourceMapText)
          : null,
      };
    },
  };
}

function inlineAngularComponentResources() {
  return {
    name: 'quest-app:inline-angular-component-resources',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (
        !id.endsWith('.ts') ||
        id.includes('/node_modules/') ||
        (!code.includes('templateUrl') &&
          !code.includes('styleUrl') &&
          !code.includes('styleUrls'))
      ) {
        return undefined;
      }

      const fileDir = dirname(id);
      let transformed = code;

      transformed = transformed.replace(
        /templateUrl:\s*['"`]([^'"`]+)['"`]\s*,?/g,
        (_, templatePath: string) =>
          `template: ${JSON.stringify(
            readFileSync(resolve(fileDir, templatePath), 'utf-8')
          )},`
      );

      transformed = transformed.replace(
        /styleUrl:\s*['"`]([^'"`]+)['"`]\s*,?/g,
        (_, stylePath: string) =>
          `styles: [${JSON.stringify(
            readFileSync(resolve(fileDir, stylePath), 'utf-8')
          )}],`
      );

      transformed = transformed.replace(
        /styleUrls:\s*\[([\s\S]*?)\]\s*,?/g,
        (_, styleUrlsBlock: string) => {
          const stylePaths = [...styleUrlsBlock.matchAll(/['"`]([^'"`]+)['"`]/g)]
            .map((match) => match[1]);

          const styles = stylePaths.map((stylePath) =>
            JSON.stringify(readFileSync(resolve(fileDir, stylePath), 'utf-8'))
          );

          return `styles: [${styles.join(', ')}],`;
        }
      );

      return transformed === code ? undefined : transformed;
    },
  };
}

const frontendTestInclude = [
  'apps/web/src/**/*.{spec,test}.ts',
  'libs/web/**/*.spec.ts',
  'libs/web/**/*.test.ts',
];

const nonVitestTestExclude = [
  'apps/api/**',
  'apps/api-e2e/**',
  'apps/web-e2e/**',
  'libs/api/**',
  'libs/shared/**',
  '**/node_modules/**',
  '**/dist/**',
  '**/.*/**',
];

export default defineConfig({
  test: {
    projects: [
      defineProject({
        plugins: [
          inlineAngularComponentResources(),
          applyAngularJitTransform(frontendTsConfigPath),
        ],
        resolve: {
          alias: loadTsConfigAliases(),
        },
        test: {
          name: 'frontend',
          include: frontendTestInclude,
          exclude: nonVitestTestExclude,
          environment: 'jsdom',
          globals: true,
          setupFiles: ['apps/web/src/test-setup.ts'],
          coverage: {
            all: true,
            provider: 'v8',
            reportsDirectory: resolve(workspaceRoot, 'coverage/frontend-vitest'),
            reporter: ['text', 'json-summary', 'html', 'lcov'],
            include: ['apps/web/src/**/*.ts', 'libs/web/**/*.ts'],
            exclude: [
              '**/*.spec.ts',
              '**/*.test.ts',
              '**/*.d.ts',
              '**/test-setup.ts',
              '**/index.ts',
              '**/public-api.ts',
              'libs/web/data-access-gql/src/lib/generated/**',
            ],
          },
        },
      }),
    ],
  },
});
