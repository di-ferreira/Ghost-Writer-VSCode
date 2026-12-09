import * as React from 'react';
import { createRoot } from 'react-dom/client';

// Nota: o CSS é carregado via <link rel="stylesheet"> em index.html
// (Vite empacota como asset). Não usamos import de CSS aqui para evitar
// a necessidade de declaração de módulo ambient (*.css) fora dos arquivos
// permitidos pelo Task Contract.

/**
 * Ponto de entrada da Webview Story Writer.
 *
 * Renderiza apenas o título por agora; os componentes de produto
 * serão adicionados nas fases seguintes (docs/ARCHITECTURE.md §3).
 */
function App(): React.JSX.Element {
  return (
    <header className="app-header">
      <h1>Story Writer</h1>
    </header>
  );
}

function main(): void {
  const rootElement = document.getElementById('root');
  if (rootElement === null) {
    throw new Error('Elemento #root não encontrado na Webview.');
  }
  const root = createRoot(rootElement);
  root.render(<App />);
}

main();
