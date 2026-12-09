import * as React from 'react';

import { EmptyState } from '../components/EmptyState';

const TASKS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'chat', label: 'Chat' },
  { id: 'autocomplete', label: 'Autocomplete' },
  { id: 'rewrite', label: 'Reescrita' },
  { id: 'agents', label: 'Agentes' },
];

export function ModelsView(): React.JSX.Element {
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

      <button type="button" className="button" disabled aria-label="Testar conexão">
        Testar conexão
      </button>
    </section>
  );
}
