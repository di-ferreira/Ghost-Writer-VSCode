import type { WebviewMessage } from '../application/messages/webviewMessages';

/**
 * API da Webview do VS Code (acquireVsCodeApi).
 *
 * A tipagem de @types/vscode não é usada: a Webview não pode importá-la
 * (o tsconfig dela não a alcança). Declaramos localmente apenas a superfície
 * usada, mantendo o contrato host↔webview intacto.
 */

interface VsCodeApi {
  postMessage(message: WebviewMessage): void;
  getState(): unknown;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VsCodeApi;

const vscodeApi: VsCodeApi = acquireVsCodeApi();

/**
 * Envia uma mensagem Webview → Host.
 *
 * NÃO serializamos: `serializeHostMessage` é host→webview apenas e exige
 * `HostMessage`. A mensagem já é o payload tipado esperado pelo Host.
 */
export function postMessage(message: WebviewMessage): void {
  vscodeApi.postMessage(message);
}

export function getState(): unknown {
  return vscodeApi.getState();
}

export function setState(state: unknown): void {
  vscodeApi.setState(state);
}
