import * as React from 'react';

export function WriterView(): React.JSX.Element {
  return (
    <section className="view" aria-labelledby="writer-title">
      <h2 id="writer-title" className="view-title">
        Writer
      </h2>
      <p className="view-purpose">Conversas e chat com o assistente literário.</p>
      <div className="empty-state" role="status">
        <span className="empty-state-title">Nenhum dado ainda.</span>
        <span className="empty-state-detail">
          As conversas aparecerão aqui assim que o Host carregar o estado.
        </span>
      </div>
    </section>
  );
}
