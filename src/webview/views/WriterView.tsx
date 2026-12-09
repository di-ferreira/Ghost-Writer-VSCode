import * as React from 'react';

import { EmptyState } from '../components/EmptyState';

export function WriterView(): React.JSX.Element {
  return (
    <section className="view" aria-labelledby="writer-title">
      <h2 id="writer-title" className="view-title">
        Writer
      </h2>
      <p className="view-purpose">Conversas e chat com o assistente literário.</p>

      <EmptyState
        title="Nenhuma conversa ainda."
        detail="Comece uma conversa para escrever com ajuda da IA."
      />

      <p className="note">Agente e modelo serão configurados nas próximas etapas.</p>

      <div className="composer">
        <textarea
          className="composer-input"
          placeholder="Escreva uma mensagem..."
          aria-label="Escreva uma mensagem"
          disabled
          rows={2}
        />
        <button type="button" className="button composer-button" disabled aria-label="Enviar">
          Enviar
        </button>
      </div>
    </section>
  );
}
