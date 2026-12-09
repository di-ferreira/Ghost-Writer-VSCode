import * as React from 'react';

import { EmptyState } from '../components/EmptyState';

export function AgentsView(): React.JSX.Element {
  return (
    <section className="view" aria-labelledby="agents-title">
      <h2 id="agents-title" className="view-title">
        Agents
      </h2>
      <p className="view-purpose">Lista, criação e edição de agentes literários.</p>

      <div className="section-header">
        <h3 className="section-header-title">Agentes literários</h3>
        <button type="button" className="button" disabled aria-label="Novo agente">
          Novo agente
        </button>
      </div>

      <EmptyState
        title="Nenhum agente literário cadastrado."
        detail="Um agente literário reúne:"
      >
        <ul className="info-list">
          <li>Nome — como o agente será identificado.</li>
          <li>Instruções — como o agente deve agir.</li>
          <li>Permissões — o que o agente pode fazer.</li>
          <li>Modelo — o modelo usado nas respostas.</li>
        </ul>
      </EmptyState>
    </section>
  );
}
