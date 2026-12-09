import * as React from 'react';

export function AgentsView(): React.JSX.Element {
  return (
    <section className="view" aria-labelledby="agents-title">
      <h2 id="agents-title" className="view-title">
        Agents
      </h2>
      <p className="view-purpose">Lista, criação e edição de agentes literários.</p>
      <div className="empty-state" role="status">
        <span className="empty-state-title">Nenhum dado ainda.</span>
        <span className="empty-state-detail">
          Os agentes aparecerão aqui assim que o Host carregar o estado.
        </span>
      </div>
    </section>
  );
}
