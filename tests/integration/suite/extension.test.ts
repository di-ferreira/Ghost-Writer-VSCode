import * as vscode from 'vscode';
import assert from 'assert';

// O VS Code Test Runner executa estes arquivos com Mocha (UI `tdd`) via
// `require()`. A interface `tdd` expõe os globals `suite`/`test` (e os hooks
// `suiteSetup`/`suiteTeardown`), não `before`/`after` — estes últimos são
// exclusivos da interface BDD. Como o projeto não instala `@types/mocha`,
// declaramos apenas os globals que realmente usamos (`suite`/`test`) para
// satisfazer o typecheck `strict` do tsconfig raiz.
declare const suite: (title: string, fn: () => void | Promise<unknown>) => void;
declare const test: (title: string, fn: () => void | Promise<unknown>) => void;

const EXPECTED_VIEW_IDS = [
  'storyWriter.writer',
  'storyWriter.agents',
  'storyWriter.models',
  'storyWriter.context',
] as const;

const EXPECTED_VIEW_CONTAINER_ID = 'storyWriter';
const EXPECTED_PACKAGE_NAME = 'story-writer';

/**
 * Localiza a extensão Story Writer em `vscode.extensions.all`.
 *
 * O manifest não define o campo `id`, então a extensão não pode ser
 * localizada por id fixo. Identificamos por `packageJSON.name` e, como
 * fallback, pela presença do view container `storyWriter` nos
 * `contributes`.
 */
function findStoryWriterExtension(): vscode.Extension<unknown> {
  const candidates = vscode.extensions.all.filter(
    (ext) =>
      ext.packageJSON?.name === EXPECTED_PACKAGE_NAME ||
      Array.isArray(ext.packageJSON?.contributes?.views?.storyWriter),
  );

  if (candidates.length !== 1) {
    throw new Error(
      `Esperava exatamente 1 extensão Story Writer em vscode.extensions.all, ` +
        `mas foram encontradas ${candidates.length}. ` +
        'Verifique se `extensionDevelopmentPath` aponta para a raiz do repositório.',
    );
  }

  const [extension] = candidates;
  if (!extension) {
    // Não deve ocorrer: o check acima garante candidates.length === 1.
    throw new Error('Falha interna: extensão Story Writer não foi localizada.');
  }

  return extension;
}

// Resolve a extensão uma única vez e cacheia o resultado. Evita hooks
// (`suiteSetup`/`suiteTeardown`) e mantém o tipo estrito sem depender da
// ordem de execução: cada teste obtém o mesmo objeto já validado.
let cachedExtension: vscode.Extension<unknown> | undefined;

function getExtension(): vscode.Extension<unknown> {
  if (!cachedExtension) {
    cachedExtension = findStoryWriterExtension();
  }
  return cachedExtension;
}

suite('Story Writer — ativação e registro de views', () => {
  test('extensão está registrada em vscode.extensions.all', () => {
    const extension = getExtension();
    assert.ok(extension, 'extensão Story Writer deve existir em vscode.extensions.all');
    assert.ok(extension.id, `extensão deve ter um id canônico, got "${extension.id}"`);
    assert.strictEqual(
      extension.packageJSON?.name,
      EXPECTED_PACKAGE_NAME,
      `packageJSON.name deve ser "${EXPECTED_PACKAGE_NAME}"`,
    );
  });

  test('extensão ativa e fica ativa', async () => {
    const extension = getExtension();
    await extension.activate();
    assert.strictEqual(
      extension.isActive,
      true,
      'extensão deve estar ativa após await extension.activate()',
    );
  });

  test('contribui o view container storyWriter na activitybar', () => {
    const extension = getExtension();
    const containers = extension.packageJSON?.contributes?.viewsContainers?.activitybar;
    assert.ok(
      Array.isArray(containers),
      'contributes.viewsContainers.activitybar deve ser um array',
    );
    assert.ok(
      containers.some((container) => container?.id === EXPECTED_VIEW_CONTAINER_ID),
      `activitybar deve conter o view container "${EXPECTED_VIEW_CONTAINER_ID}"`,
    );
  });

  test('contribui as quatro views do Story Writer', () => {
    const extension = getExtension();
    const views = extension.packageJSON?.contributes?.views?.storyWriter;
    assert.ok(Array.isArray(views), 'contributes.views.storyWriter deve ser um array');
    const actualIds = views.map((view) => view?.id);
    assert.deepStrictEqual(
      [...actualIds].sort(),
      [...EXPECTED_VIEW_IDS].sort(),
      `views esperadas: ${EXPECTED_VIEW_IDS.join(', ')}; got: ${actualIds.join(', ')}`,
    );
  });
});
