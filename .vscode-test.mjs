/**
 * Configuração do VS Code Test Runner (@vscode/test-cli).
 *
 * - `files`: globs resolvidos em relação à pasta da config (raiz do repositório).
 * - `useInstallation.fromPath`: usa a instalação local de VS Code, evitando
 *   download pela rede (necessário em ambientes offline/GUI).
 * - `extensionDevelopmentPath` não precisa ser definido: o test-cli resolve
 *   para a pasta da config (raiz), onde o manifest `package.json` vive.
 */
export default {
  tests: [
    {
      files: 'tests/integration/suite/**/*.test.ts',
      useInstallation: {
        fromPath: 'C:\\Users\\Administrator\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe',
      },
    },
  ],
};
