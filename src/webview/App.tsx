import * as React from 'react';

import type { ViewId } from '../application/messages/webviewMessages';
import { useStoryWriterStore } from './store';
import { WriterView } from './views/WriterView';
import { AgentsView } from './views/AgentsView';
import { ModelsView } from './views/ModelsView';
import { ContextView } from './views/ContextView';

const viewComponents: Record<ViewId, React.ComponentType> = {
  writer: WriterView,
  agents: AgentsView,
  models: ModelsView,
  context: ContextView,
};

function LoadingState(): React.JSX.Element {
  return (
    <main className="app-main">
      <div className="status-state" role="status" aria-live="polite">
        <span className="status-state-title">Carregando…</span>
        <span className="status-state-detail">Preparando o Story Writer.</span>
      </div>
    </main>
  );
}

function ErrorState(props: { message: string }): React.JSX.Element {
  return (
    <main className="app-main">
      <div className="status-state status-state-error" role="alert">
        <span className="status-state-title">Não foi possível carregar o Story Writer.</span>
        <span className="status-state-detail">{props.message}</span>
      </div>
    </main>
  );
}

export function App(): React.JSX.Element {
  const view = useStoryWriterStore((state) => state.view);
  const status = useStoryWriterStore((state) => state.status);
  const errorMessage = useStoryWriterStore((state) => state.errorMessage);

  if (status === 'loading') {
    return (
      <>
        <header className="app-header">
          <h1 className="app-title">Story Writer</h1>
        </header>
        <LoadingState />
      </>
    );
  }

  if (status === 'error') {
    return (
      <>
        <header className="app-header">
          <h1 className="app-title">Story Writer</h1>
        </header>
        <ErrorState message={errorMessage ?? 'Erro desconhecido.'} />
      </>
    );
  }

  const ViewComponent = viewComponents[view];

  return (
    <>
      <header className="app-header">
        <h1 className="app-title">Story Writer</h1>
      </header>
      <main className="app-main">
        <ViewComponent />
      </main>
    </>
  );
}
