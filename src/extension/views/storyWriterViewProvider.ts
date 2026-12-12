import * as vscode from 'vscode';
import { readFileSync } from 'node:fs';

import type { Logger } from '../../application/ports/logger';
import { redactSensitiveText } from '../../application/logging/redact';
import { parseWebviewMessage } from '../../application/messages/webviewMessages';
import type { HostMessage, ViewId } from '../../application/messages/webviewMessages';
import { OpenAiCompatibleProvider } from '../../infrastructure/providers/openAiCompatibleProvider';
import { FileSystemAgentRepository } from '../../infrastructure/agents/fileSystemAgentRepository';
import { createLiteraryAgent, updateLiteraryAgent } from '../../domain/agents/literaryAgent';
import { buildWebviewHtml, createNonce, extractAssetPaths } from './webviewHtml';

const FALLBACK_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none';" />
</head>
<body>
  <p>Nao foi possível carregar a interface do Story Writer. Execute o build da Webview.</p>
</body>
</html>
`;

export class StoryWriterViewProvider implements vscode.WebviewViewProvider {
  private readonly agentRepo: FileSystemAgentRepository;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly viewId: ViewId,
    private readonly logger: Logger,
    private readonly baseUrl: string,
    globalStoragePath?: string,
  ) {
    const projectRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    this.agentRepo = new FileSystemAgentRepository({ projectRoot, globalRoot: globalStoragePath ?? extensionUri.fsPath });
  }

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    try {
      this.render(webviewView);
      this.bindMessages(webviewView);
    } catch (error) {
      this.logger.error('Falha ao carregar a Webview do Story Writer', error);
      webviewView.webview.options = { enableScripts: false, localResourceRoots: [] };
      webviewView.webview.html = FALLBACK_HTML;
    }
  }

  private bindMessages(webviewView: vscode.WebviewView): void {
    webviewView.webview.onDidReceiveMessage((raw: unknown) => {
      const result = parseWebviewMessage(raw);
      if (!result.ok) {
        this.logger.warn('Mensagem inválida recebida da Webview', {
          viewId: this.viewId,
          error: result.error,
        });
        return;
      }

      const message = result.value;
      if (message.type === 'ready' || message.type === 'requestState') {
        if (message.type === 'requestState' && message.view !== this.viewId) {
          this.logger.warn('View solicitada nao corresponde ao provider', {
            expected: this.viewId,
            received: message.view,
          });
          return;
        }

        const state: HostMessage = {
          type: 'state',
          view: this.viewId,
          schemaVersion: 1,
        };
        void webviewView.webview.postMessage(state);
        if (this.viewId === 'agents') {
          void this.sendAgents(webviewView);
        }
      } else if (message.type === 'testConnection') {
        void this.testConnection(webviewView);
      } else if (message.type === 'listAgents') {
        void this.sendAgents(webviewView);
      } else if (message.type === 'saveAgent') {
        void this.saveAgent(webviewView, message.agent);
      } else if (message.type === 'deleteAgent') {
        void this.deleteAgent(webviewView, message.id, message.scope);
      }
    });
  }

  private async sendAgents(webviewView: vscode.WebviewView): Promise<void> {
    try {
      const project = await this.agentRepo.list('project').catch(() => []);
      const global = await this.agentRepo.list('global').catch(() => []);
      const agents = [...project, ...global].map((a) => ({
        id: a.id, name: a.name, description: a.description, instructions: a.instructions, scope: a.scope, updatedAt: a.updatedAt,
      }));
      void webviewView.webview.postMessage({ type: 'agentsList', agents });
    } catch (error) {
      this.logger.error('Falha ao listar agentes', error);
      void webviewView.webview.postMessage({ type: 'error', message: 'Falha ao listar agentes.' });
    }
  }

  private async saveAgent(webviewView: vscode.WebviewView, payload: { id?: string; name: string; description?: string; instructions: string; scope: 'project' | 'global' }): Promise<void> {
    try {
      const now = new Date();
      if (payload.id) {
        const existing = await this.agentRepo.get(payload.scope, payload.id);
        if (existing) {
          await this.agentRepo.save(updateLiteraryAgent(existing, { name: payload.name, description: payload.description ?? '', instructions: payload.instructions }, now));
        } else {
          await this.agentRepo.save(createLiteraryAgent({ name: payload.name, description: payload.description ?? '', instructions: payload.instructions, scope: payload.scope, now }));
        }
      } else {
        await this.agentRepo.save(createLiteraryAgent({ name: payload.name, description: payload.description ?? '', instructions: payload.instructions, scope: payload.scope, now }));
      }
      await this.sendAgents(webviewView);
    } catch (error) {
      this.logger.error('Falha ao salvar agente', error);
      void webviewView.webview.postMessage({ type: 'error', message: 'Falha ao salvar agente.' });
    }
  }

  private async deleteAgent(webviewView: vscode.WebviewView, id: string, scope: 'project' | 'global'): Promise<void> {
    try {
      await this.agentRepo.remove(scope, id);
      await this.sendAgents(webviewView);
    } catch (error) {
      this.logger.error('Falha ao remover agente', error);
      void webviewView.webview.postMessage({ type: 'error', message: 'Falha ao remover agente.' });
    }
  }

  private async testConnection(webviewView: vscode.WebviewView): Promise<void> {
    const provider = new OpenAiCompatibleProvider({
      id: 'llama-swap',
      name: 'llama-swap',
      baseUrl: this.baseUrl,
      timeoutMs: 10000,
      fetchFn: undefined,
    });
    try {
      const validation = await provider.validateConnection();
      if (!validation.ok) {
        void webviewView.webview.postMessage({
          type: 'connectionResult',
          ok: false,
          latencyMs: validation.latencyMs,
          message: redactSensitiveText(validation.message),
          models: [],
        });
        return;
      }
      const models = await provider.listModels();
      void webviewView.webview.postMessage({
        type: 'connectionResult',
        ok: true,
        latencyMs: validation.latencyMs,
        message: redactSensitiveText(validation.message),
        models: models.map((model) => ({
          id: model.ref.modelId,
          displayName: model.displayName,
          contextLength: model.contextLength,
        })),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro desconhecido';
      this.logger.error('Falha ao testar conexao do provedor llama-swap', error);
      void webviewView.webview.postMessage({
        type: 'connectionResult',
        ok: false,
        latencyMs: 0,
        message: redactSensitiveText(message),
        models: [],
      });
    }
  }

  private render(webviewView: vscode.WebviewView): void {
    const webview = webviewView.webview;
    webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview')],
    };

    const indexHtml = readFileSync(
      vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', 'index.html').fsPath,
      'utf8',
    );
    const { script, style } = extractAssetPaths(indexHtml);

    webview.html = buildWebviewHtml({
      viewId: this.viewId,
      cspSource: webview.cspSource,
      nonce: createNonce(),
      assets: {
        scriptUri: webview
          .asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', script))
          .toString(),
        styleUri: webview
          .asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'dist', 'webview', style))
          .toString(),
      },
    });
  }
}
