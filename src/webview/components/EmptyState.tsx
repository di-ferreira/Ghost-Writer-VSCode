import * as React from 'react';

export interface EmptyStateProps {
  title: string;
  detail?: string;
  children?: React.ReactNode;
}

/**
 * Estado vazio compartilhado das views. Informação pura: sem dados,
 * sem lógica de negócio. O container é uma live region silenciosa (role="status")
 * para que leitores de tela anunciem a troca de estados.
 */
export function EmptyState({ title, detail, children }: EmptyStateProps): React.JSX.Element {
  return (
    <div className="empty-state" role="status">
      <span className="empty-state-title">{title}</span>
      {detail ? <span className="empty-state-detail">{detail}</span> : null}
      {children}
    </div>
  );
}
