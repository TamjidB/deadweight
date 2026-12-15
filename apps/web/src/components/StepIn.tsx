import { useId } from 'react';
import type { Input, Project } from '@deadweight/engine';
import { money } from '../format';
import { newId } from '../model';
import { TERMS } from '../plain';
import { NumberInput, Question, Segmented, TextArea, TextInput } from './fields';
import { Icon } from './Icon';

interface Props {
  project: Project;
  onChange: (patch: Partial<Project>) => void;
}

export function StepIn({ project, onChange }: Props) {
  const titleId = useId();
  const orgId = useId();
  const descId = useId();
  const { inputs } = project;
  const patchInput = (id: string, p: Partial<Input>) => onChange({ inputs: inputs.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const total = inputs.reduce((s, i) => s + i.amount, 0);

  return (
    <>
      <Question label="What is the program called?" htmlFor={titleId}>
        <TextInput id={titleId} wide value={project.title} placeholder="For example: Tenant Support Program" onChange={(title) => onChange({ title })} />
      </Question>
      <Question label="Which organization runs it?" htmlFor={orgId}>
        <TextInput id={orgId} wide value={project.organization} onChange={(organization) => onChange({ organization })} />
      </Question>
      <Question label="In a sentence, what does it do?" htmlFor={descId}>
        <TextArea id={descId} value={project.description} onChange={(description) => onChange({ description })} />
      </Question>
      <Question legend="Are you looking ahead or looking back?" term={TERMS.type}>
        <Segmented
          legend="Are you looking ahead or looking back?"
          hideLegend
          options={[
            { value: 'forecast', label: 'Looking ahead: a forecast' },
            { value: 'evaluative', label: 'Looking back: it has run' },
          ]}
          value={project.type}
          onChange={(type) => onChange({ type })}
        />
      </Question>

      <Question
        legend="What does the program use?"
        hint={`Everything it takes to run, in ${project.priceYear} dollars. Count donated time, goods and space too, at what they would cost to buy.`}
        term={TERMS.inputs}
      >
        <table className="sheet sheet-inputs">
          <thead>
            <tr>
              <th scope="col">What it is</th>
              <th scope="col" className="num">
                Value
              </th>
              <th scope="col">Donated or in-kind</th>
              <th scope="col">
                <span className="visually-hidden">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {inputs.map((i, n) => (
              <tr key={i.id}>
                <td>
                  <TextInput
                    label={`Input ${n + 1}: what it is`}
                    value={i.description}
                    placeholder={n === 0 ? 'Grant from the city' : 'Volunteer hours'}
                    onChange={(description) => patchInput(i.id, { description })}
                  />
                </td>
                <td className="num">
                  <NumberInput label={`Input ${n + 1}: value`} format="money" value={i.amount} onChange={(amount) => patchInput(i.id, { amount })} />
                </td>
                <td>
                  <label className="check">
                    <input type="checkbox" checked={i.inKind} onChange={(e) => patchInput(i.id, { inKind: e.target.checked })} />
                    <span>In-kind</span>
                  </label>
                </td>
                <td>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Remove ${i.description || `input ${n + 1}`}`}
                    disabled={inputs.length === 1}
                    onClick={() => onChange({ inputs: inputs.filter((x) => x.id !== i.id) })}
                  >
                    <Icon name="close" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total put in</th>
              <td className="num figure">{money(total)}</td>
              <td colSpan={2} />
            </tr>
          </tfoot>
        </table>
        <button
          type="button"
          className="button button-quiet"
          onClick={() => onChange({ inputs: [...inputs, { id: newId('input'), description: '', amount: 0, inKind: false }] })}
        >
          <Icon name="plus" />
          Add another
        </button>
      </Question>
    </>
  );
}
