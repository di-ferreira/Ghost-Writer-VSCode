import * as React from 'react';

export function ModelsView(): React.JSX.Element {
  return (
    <section className="view" aria-labelledby="models-title">
      <h2 id="models-title" className="view-title">
        Models
      </h2>
      <p className="view-purpose">Provedores, modelos e teste de conexão.</p>
      <div className="empty-state" role="status">
        <span className="empty-state-title">Nenhum dado ainda.</span>
        <span className="empty-state-detail">
          Os provedores e modelos aparecerão aqui assim que o Host carregar o estado.
        </span>
      </div>
    </section>
  );
}
