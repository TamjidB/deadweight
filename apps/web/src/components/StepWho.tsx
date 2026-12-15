import type { Project, Stakeholder } from '@deadweight/engine';
import { newId } from '../model';
import { TERMS } from '../plain';
import { Question, TextInput } from './fields';
import { Icon } from './Icon';

interface Props {
  project: Project;
  onChange: (patch: Partial<Project>) => void;
}

export function StepWho({ project, onChange }: Props) {
  const { stakeholders } = project;
  const patch = (id: string, p: Partial<Stakeholder>) =>
    onChange({ stakeholders: stakeholders.map((s) => (s.id === id ? { ...s, ...p } : s)) });

  return (
    <Question
      legend="Which groups of people experience a change because of the program?"
      hint="Think beyond participants: families, neighbours, and the governments that spend less when things go well. For each, note how you found out what changed for them."
      term={TERMS.stakeholders}
    >
      <ol className="group-list">
        {stakeholders.map((s, n) => {
          const used = project.outcomes.some((o) => o.stakeholderId === s.id);
          return (
            <li key={s.id} className="group">
              <span className="group-n" aria-hidden="true">
                {n + 1}
              </span>
              <div className="group-fields">
                <label className="field">
                  <span className="field-label">Group</span>
                  <TextInput value={s.name} placeholder={n === 0 ? 'Tenants' : 'Provincial government'} onChange={(name) => patch(s.id, { name })} />
                </label>
                <label className="field">
                  <span className="field-label">How did you find out what changed for them?</span>
                  <TextInput
                    value={s.involvement}
                    placeholder="For example: interviews with 12 tenants in March"
                    onChange={(involvement) => patch(s.id, { involvement })}
                  />
                </label>
              </div>
              <button
                type="button"
                className="icon-button"
                disabled={used || stakeholders.length === 1}
                aria-label={`Remove ${s.name || `group ${n + 1}`}`}
                title={used ? 'Move or remove their outcomes first' : undefined}
                onClick={() => onChange({ stakeholders: stakeholders.filter((x) => x.id !== s.id) })}
              >
                <Icon name="close" />
              </button>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className="button button-quiet"
        onClick={() => onChange({ stakeholders: [...stakeholders, { id: newId('stakeholder'), name: '', involvement: '' }] })}
      >
        <Icon name="plus" />
        Add a group
      </button>
    </Question>
  );
}
