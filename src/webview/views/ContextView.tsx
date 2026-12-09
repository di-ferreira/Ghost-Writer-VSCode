import * as React from 'react';

export function ContextView(): React.JSX.Element {
  return (
    <section className="view" aria-labelledby="context-title">
      <h2 id="context-title" className="view-title">
        Context
      </h2>
      <p className="view-purpose">
        Personagens, lugares, glossário, linha do tempo e worldbuilding.
      </p>
      <div className="empty-state" role="status">
        <span className="empty-state-title">Nenhum dado ainda.</span>
        <span className="empty-state-detail">
          O contexto literário aparecerá aqui assim que o Host carregar o estado.
        </span>
      </div>
    </section>
  );
}
