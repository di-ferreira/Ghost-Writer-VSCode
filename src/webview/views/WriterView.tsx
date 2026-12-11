import { useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { useStoryWriterStore } from '../store';

type RewriteState = 'empty' | 'loading' | 'preview' | 'error';

export function WriterView() {
  const view = useStoryWriterStore((state) => state.view);
  const [rewriteState] = useState<RewriteState>('empty');

  return (
    <section className="view" aria-labelledby="view-title">
      <h2 id="view-title" className="view-title">Writer</h2>
      <p className="view-purpose">Escrita, reescrita e continuidade de texto com contexto literário.</p>
      <div className="section-header">
        <p className="section-title">Conversa</p>
        <p className="view-status">View ativa: {view}</p>
      </div>
      <div className="chat-shell">
        <div className="chat-history" aria-live="polite">
          <EmptyState
            title="Nenhuma conversa iniciada."
            detail="Use esta área para conversar com a IA sobre sua cena, capítulo ou trecho."
          >
            <ul className="info-list">
              <li>Continuar cena a partir do cursor</li>
              <li>Pedir reescrita de um trecho</li>
              <li>Discutir personagem, conflito ou tom</li>
            </ul>
          </EmptyState>
        </div>
        <div className="chat-composer" aria-label="Área de composição">
          <label className="field-label" htmlFor="writer-message">Mensagem</label>
          <textarea id="writer-message" className="composer-input" rows={4} placeholder="Escreva uma instrução para a IA..." disabled />
          <div className="composer-actions">
            <button type="button" className="button button-primary" disabled>Enviar</button>
            <button type="button" className="button" disabled>Usar seleção</button>
          </div>
        </div>
      </div>

      <div className="section-header" style={{ marginTop: 12 }}>
        <p className="section-title">Reescrita / Diff</p>
        <span className="chip">{rewriteState}</span>
      </div>
      <div className="card" aria-label="Preview de reescrita">
        {rewriteState === 'empty' ? (
          <p className="muted">Selecione um trecho no editor e peça uma reescrita para ver o diff aqui.</p>
        ) : null}
        <div className="diff-grid">
          <div>
            <p className="field-label">Original</p>
            <pre className="diff-block" aria-label="Texto original">(sem proposta)</pre>
          </div>
          <div>
            <p className="field-label">Proposta</p>
            <pre className="diff-block" aria-label="Texto proposto">(sem proposta)</pre>
          </div>
        </div>
        <div className="composer-actions">
          <button type="button" className="button button-primary" disabled aria-label="Aceitar reescrita">Aceitar</button>
          <button type="button" className="button" disabled aria-label="Rejeitar reescrita">Rejeitar</button>
          <button type="button" className="button" disabled aria-label="Regenerar reescrita">Regenerar</button>
        </div>
      </div>
    </section>
  );
}
