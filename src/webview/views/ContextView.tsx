import * as React from 'react';

interface ContextSection {
  id: string;
  label: string;
  empty: string;
}

const SECTIONS: ReadonlyArray<ContextSection> = [
  { id: 'characters', label: 'Personagens', empty: 'Nenhum personagem cadastrado.' },
  { id: 'places', label: 'Lugares', empty: 'Nenhum lugar cadastrado.' },
  { id: 'glossary', label: 'Glossário', empty: 'Nenhum termo no glossário.' },
  { id: 'timeline', label: 'Linha do tempo', empty: 'Nenhum evento na linha do tempo.' },
  { id: 'worldbuilding', label: 'Worldbuilding', empty: 'Nenhum dado de worldbuilding.' },
];

export function ContextView(): React.JSX.Element {
  return (
    <section className="view" aria-labelledby="context-title">
      <h2 id="context-title" className="view-title">Context</h2>
      <p className="view-purpose">Personagens, lugares, glossário, linha do tempo e worldbuilding.</p>
      <p className="muted">Gestão local mínima (sem persistência/wiring nesta fase).</p>
      <ul className="context-list">
        {SECTIONS.map((section) => (
          <li className="context-item" key={section.id}>
            <div className="context-item-header">
              <h3 className="context-item-title">{section.label}</h3>
              <span className="context-item-count" aria-hidden="true">0</span>
            </div>
            <p className="context-item-empty">{section.empty}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
