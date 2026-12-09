import * as vscode from 'vscode';

/**
 * Provedor de Webview provisório (T1.02).
 *
 * Exibe apenas uma tela estática com o título da view. Será substituído
 * pelo host React (T1.06), que renderiza a interface real de cada seção.
 */
export class PlaceholderViewProvider implements vscode.WebviewViewProvider {
  constructor(private readonly title: string) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    webviewView.webview.options = { enableScripts: false, localResourceRoots: [] };
    webviewView.webview.html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none';" />
  <title>${this.title}</title>
</head>
<body>
  <h2>${this.title}</h2>
  <p>A interface real desta seção estará disponível na etapa T1.06.</p>
</body>
</html>
`;
  }
}
