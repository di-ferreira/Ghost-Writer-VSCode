import * as React from 'react';

import { EmptyState } from '../components/EmptyState';

type AgentScope = 'project' | 'global';

interface Agent {
  id: string;
  name: string;
  description: string;
  instructions: string;
  scope: AgentScope;
}

const SCOPE_LABELS: Record<AgentScope, string> = {
  project: 'Projeto',
  global: 'Global',
};

const SCOPE_OPTIONS: AgentScope[] = ['project', 'global'];

function createId(): string {
  return `agent-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface AgentDraft {
  name: string;
  description: string;
  instructions: string;
  scope: AgentScope;
}

const EMPTY_DRAFT: AgentDraft = {
  name: '',
  description: '',
  instructions: '',
  scope: 'project',
};

export function AgentsView(): React.JSX.Element {
  const [agents, setAgents] = React.useState<Agent[]>([]);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<AgentDraft>(EMPTY_DRAFT);
  const [nameError, setNameError] = React.useState<string | null>(null);

  function openNewForm(): void {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setNameError(null);
    setIsFormOpen(true);
  }

  function openEditForm(agent: Agent): void {
    setEditingId(agent.id);
    setDraft({
      name: agent.name,
      description: agent.description,
      instructions: agent.instructions,
      scope: agent.scope,
    });
    setNameError(null);
    setIsFormOpen(true);
  }

  function closeForm(): void {
    setIsFormOpen(false);
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
    setNameError(null);
  }

  function updateDraft(patch: Partial<AgentDraft>): void {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setNameError('Informe um nome para o agente.');
      return;
    }
    const description = draft.description.trim();
    const instructions = draft.instructions.trim();
    if (editingId !== null) {
      setAgents((current) =>
        current.map((agent) =>
          agent.id === editingId
            ? { ...agent, name, description, instructions, scope: draft.scope }
            : agent,
        ),
      );
    } else {
      setAgents((current) => [
        ...current,
        { id: createId(), name, description, instructions, scope: draft.scope },
      ]);
    }
    closeForm();
  }

  function handleDelete(id: string): void {
    setAgents((current) => current.filter((agent) => agent.id !== id));
  }

  const editingAgent =
    editingId !== null
      ? agents.find((agent) => agent.id === editingId) ?? null
      : null;

  return (
    <section className="view" aria-labelledby="agents-title">
      <h2 id="agents-title" className="view-title">
        Agents
      </h2>
      <p className="view-purpose">Lista, criação e edição de agentes literários.</p>

      <div className="section-header">
        <h3 className="section-header-title">Agentes literários</h3>
        <button
          type="button"
          className="button"
          onClick={openNewForm}
          disabled={isFormOpen}
          aria-label="Novo agente"
        >
          Novo agente
        </button>
      </div>

      {isFormOpen ? (
        <AgentsForm
          editing={editingAgent !== null}
          draft={draft}
          nameError={nameError}
          onDraftChange={updateDraft}
          onSave={handleSave}
          onCancel={closeForm}
        />
      ) : null}

      {!isFormOpen && (
        agents.length === 0 ? (
          <EmptyState
            title="Nenhum agente literário cadastrado."
            detail="Um agente literário reúne:"
          >
            <ul className="info-list">
              <li>Nome — como o agente será identificado.</li>
              <li>Instruções — como o agente deve agir.</li>
              <li>Escopo — projeto ou global.</li>
            </ul>
          </EmptyState>
        ) : (
          <ul className="agents-list" aria-label="Agentes cadastrados">
            {agents.map((agent) => (
              <li key={agent.id} className="agents-item">
                <div className="agents-item-header">
                  <h4 className="agents-item-title">{agent.name}</h4>
                  <span className="agents-scope">{SCOPE_LABELS[agent.scope]}</span>
                </div>
                {agent.description ? (
                  <p className="agents-item-description">{agent.description}</p>
                ) : null}
                <div className="agents-item-actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() => openEditForm(agent)}
                    aria-label={`Editar agente ${agent.name}`}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="button"
                    onClick={() => handleDelete(agent.id)}
                    aria-label={`Excluir agente ${agent.name}`}
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )
      )}
    </section>
  );
}

interface AgentsFormProps {
  editing: boolean;
  draft: AgentDraft;
  nameError: string | null;
  onDraftChange: (patch: Partial<AgentDraft>) => void;
  onSave: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

function AgentsForm({
  editing,
  draft,
  nameError,
  onDraftChange,
  onSave,
  onCancel,
}: AgentsFormProps): React.JSX.Element {
  return (
    <form
      className="agents-form"
      onSubmit={onSave}
      aria-label={editing ? 'Editar agente' : 'Novo agente'}
    >
      <div className="agents-field">
        <label htmlFor="agents-name">Nome</label>
        <input
          id="agents-name"
          className="agents-input"
          type="text"
          value={draft.name}
          onChange={(event) => onDraftChange({ name: event.target.value })}
          aria-required="true"
          aria-invalid={nameError !== null}
          aria-describedby={nameError ? 'agents-name-error' : undefined}
          placeholder="Nome do agente"
          autoComplete="off"
        />
        {nameError !== null ? (
          <p className="agents-field-error" id="agents-name-error" role="alert">
            {nameError}
          </p>
        ) : null}
      </div>

      <div className="agents-field">
        <label htmlFor="agents-description">Descrição</label>
        <input
          id="agents-description"
          className="agents-input"
          type="text"
          value={draft.description}
          onChange={(event) => onDraftChange({ description: event.target.value })}
          placeholder="Uma frase curta"
          autoComplete="off"
        />
      </div>

      <div className="agents-field">
        <label htmlFor="agents-instructions">Instruções</label>
        <textarea
          id="agents-instructions"
          className="agents-input agents-textarea"
          value={draft.instructions}
          onChange={(event) => onDraftChange({ instructions: event.target.value })}
          rows={4}
          placeholder="Como o agente deve agir..."
        />
      </div>

      <fieldset className="agents-scope-group">
        <legend className="agents-scope-legend">Escopo</legend>
        {SCOPE_OPTIONS.map((scope) => (
          <label
            key={scope}
            className="agents-scope-option"
            htmlFor={`agents-scope-${scope}`}
          >
            <input
              id={`agents-scope-${scope}`}
              name="agents-scope"
              type="radio"
              value={scope}
              checked={draft.scope === scope}
              onChange={() => onDraftChange({ scope })}
            />
            {SCOPE_LABELS[scope]}
          </label>
        ))}
      </fieldset>

      <div className="agents-form-actions">
        <button type="submit" className="button">
          {editing ? 'Salvar alterações' : 'Salvar'}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
