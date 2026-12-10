import * as React from 'react';

import { EmptyState } from '../components/EmptyState';
import { useStoryWriterStore } from '../store';
import { postMessage } from '../vscode';

const TASKS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'chat', label: 'Chat' },
  { id: 'autocomplete', label: 'Autocomplete' },
  { id: 'rewrite', label: 'Reescrita' },
  { id: 'agents', label: 'Agentes' },
];

function formatContextLength(contextLength: number | null): string {
  return contextLength === null ? 'desconhecido' : `${contextLength} tokens`;
}

function ConnectionStatus({ status, message, latencyMs }: {
  status: 'idle' | 'loading' | 'ok' | 'error';
  message: string | null;
  latencyMs: number | null;
}): React.JSX.Element {
  if (status === 'idle') {
    return <p className="connection-status connection-status-idle">Teste a conexão para ver os modelos disponíveis.</p>;
  }
  if (status === 'loading') {
    return (
      <p className="connection-status connection-status-loading">
        Testando conexão…
      </p>
    );
  }
  const latency = latencyMs === null ? '' : ` (${latencyMs} ms)`;
  if (status === 'error') {
    return <p className="connection-status connection-status-error">{message}{latency}</p>;
  }
  return <p className="connection-status connection-status-ok">{message}{latency}</p>;
}

export function ModelsView(): React.JSX.Element {
  const { connectionStatus, connectionMessage, connectionLatencyMs, models } =
    useStoryWriterStore();

  const isTesting = connectionStatus === 'loading';

  function handleTestConnection(): void {
    useStoryWriterStore.getState().startConnectionTest();
    postMessage({ type: 'testConnection' });
  }

  return (
    <section className="view" aria-labelledby="models-title">
      <h2 id="models-title" className="view-title">
        Models
      </h2>
      <p className="view-purpose">Provedores, modelos e teste de conexão.</p>

      <div className="models-block">
        <h3 className="models-block-title">Provedores</h3>
        <EmptyState title="Nenhum provedor configurado." />
      </div>

      <div className="models-block">
        <h3 className="models-block-title">Conexão</h3>
        <ConnectionStatus
          status={connectionStatus}
          message={connectionMessage}
          latencyMs={connectionLatencyMs}
        />
        <button
          type="button"
          className="button"
          onClick={handleTestConnection}
          disabled={isTesting}
          aria-busy={isTesting}
        >
          {isTesting ? 'Testando conexão…' : 'Testar conexão'}
        </button>
        {(connectionStatus === 'ok' || connectionStatus === 'error') && (
          <dl className="models-list" aria-label="Modelos disponíveis">
            {models.length > 0 ? (
              models.map((model) => (
                <div className="models-row" key={model.id}>
                  <dt className="models-task">{model.displayName}</dt>
                  <dd className="models-value">{model.id}</dd>
                  <dd className="models-value">
                    {formatContextLength(model.contextLength)}
                  </dd>
                </div>
              ))
            ) : (
              <p className="connection-status connection-status-idle">
                Nenhum modelo encontrado.
              </p>
            )}
          </dl>
        )}
      </div>

      <div className="models-block">
        <h3 className="models-block-title">Modelo por tarefa</h3>
        <dl className="models-list">
          {TASKS.map((task) => (
            <div className="models-row" key={task.id}>
              <dt className="models-task">{task.label}</dt>
              <dd className="models-value">Não definido</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
