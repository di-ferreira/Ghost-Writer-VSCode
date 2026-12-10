import { createRoot } from 'react-dom/client';

import {
  parseHostMessage,
  viewIdSchema,
} from '../application/messages/webviewMessages';
import type { ViewId } from '../application/messages/webviewMessages';
import { App } from './App';
import { useStoryWriterStore } from './store';
import { postMessage } from './vscode';

// Nota: o CSS é carregado via <link rel="stylesheet"> em index.html
// (Vite empacota como asset). Não usamos import de CSS aqui para evitar
// a necessidade de declaração de módulo ambient (*.css) fora dos arquivos
// permitidos pelo Task Contract.

function getInitialView(rootElement: HTMLElement | null): ViewId {
  const raw = rootElement?.dataset.view;
  const parsed = viewIdSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }
  return 'writer';
}

function handleHostMessage(raw: unknown): void {
  const result = parseHostMessage(raw);
  if (!result.ok) {
    return;
  }
  const message = result.value;
  if (message.type === 'state') {
    useStoryWriterStore.getState().setReady(message.schemaVersion);
  } else if (message.type === 'error') {
    useStoryWriterStore.getState().setError(message.message);
  } else if (message.type === 'connectionResult') {
    useStoryWriterStore
      .getState()
      .setConnectionResult({
        ok: message.ok,
        latencyMs: message.latencyMs,
        message: message.message,
        models: message.models,
      });
  }
}

function main(): void {
  const rootElement = document.getElementById('root');
  if (rootElement === null) {
    throw new Error('Elemento #root não encontrado na Webview.');
  }

  const initialView = getInitialView(rootElement);

  const store = useStoryWriterStore.getState();
  store.setView(initialView);

  window.addEventListener('message', (event) => {
    handleHostMessage(event.data);
  });

  const root = createRoot(rootElement);
  root.render(<App />);

  postMessage({ type: 'ready' });
  postMessage({ type: 'requestState', view: initialView });
}

main();
