import { useEffect, useRef } from 'react';
import type { AdjustmentWaterfall, Analysis, Project } from '@deadweight/engine';
import { money, moneyShort, percent, plural, ratio } from '../format';
import { removedShare, type StepState } from '../model';
import { STEPS, type StepId } from '../plain';
import { Icon } from './Icon';

interface Props {
  project: Project;
  analysis: Analysis;
  waterfall: AdjustmentWaterfall;
  active?: StepId;
  states?: Record<StepId, StepState>;
  onSelect: (step: StepId) => void;
  /** Label for the navigation landmark. */
  label: string;
  id?: string;
}

function figures(project: Project, a: Analysis, w: AdjustmentWaterfall): Record<StepId, { figure: string; short: string; sub: string }> {
  const inKind = project.inputs.filter((i) => i.inKind).length;
  const names = project.stakeholders.map((s) => s.name.trim()).filter(Boolean);
  const valued = project.outcomes.filter((o) => o.proxy).length;
  const removed = w.before - w.after;
  const { central, conservative, optimistic } = a;
  return {
    in: {
      figure: money(central.inputsTotal),
      short: moneyShort(central.inputsTotal),
      sub: `${plural(project.inputs.length, 'item')}${inKind ? `, ${inKind} donated or in-kind` : ''}`,
    },
    who: {
      figure: plural(project.stakeholders.length, 'group'),
      short: String(project.stakeholders.length),
      sub: names.length ? names.join(', ') : 'Not named yet',
    },
    what: {
      figure: plural(project.outcomes.length, 'outcome'),
      short: String(project.outcomes.length),
      sub: valued ? `Worth ${money(w.before)} if the program caused all of it` : 'None given a dollar value yet',
    },
    anyway: {
      figure: w.before > 0 ? `− ${money(removed)}` : '−',
      short: w.before > 0 ? `−${moneyShort(removed)}` : '−',
      sub: w.before > 0 ? `${percent(removedShare(w))} of that value taken away` : 'Nothing to take away yet',
    },
    result: {
      figure: ratio(central.ratio),
      short: central.ratio === null ? '−' : central.ratio.toFixed(2),
      sub:
        central.ratio === null
          ? 'Add what the program costs'
          : `Range ${conservative.ratio?.toFixed(2)} to ${optimistic.ratio?.toFixed(2)}`,
    },
  };
}

/** The logic model as five boxes joined by arrows. It summarizes the project and is the way between steps. */
export function Strip({ project, analysis, waterfall, active, states, onSelect, label, id }: Props) {
  const f = figures(project, analysis, waterfall);
  // Remember last render's figures so a changed one can be marked; the first render marks nothing.
  // The mark stays with the changed value until it changes again, so other edits don't cut the animation short.
  const previous = useRef<Record<StepId, string> | null>(null);
  const changed = useRef<Partial<Record<StepId, string>>>({});
  if (previous.current) {
    for (const s of STEPS) if (previous.current[s.id] !== f[s.id].figure) changed.current[s.id] = f[s.id].figure;
  }
  useEffect(() => {
    previous.current = Object.fromEntries(STEPS.map((s) => [s.id, f[s.id].figure])) as Record<StepId, string>;
  });
  return (
    <nav className="strip" aria-label={label} id={id}>
      <ol className="strip-boxes">
        {STEPS.map((s) => {
          const state = states?.[s.id];
          const isActive = active === s.id;
          return (
            <li key={s.id} className={`box${isActive ? ' is-active' : ''}${s.id === 'result' ? ' box-result' : ''}`}>
              <button type="button" className="box-hit" aria-current={isActive ? 'step' : undefined} onClick={() => onSelect(s.id)}>
                <span className="box-head">
                  <span className="box-n">{s.n}</span>
                  <span className="box-title">{s.title}</span>
                  <span className="box-short" aria-hidden="true">
                    {s.short}
                  </span>
                </span>
                <span
                  key={f[s.id].figure}
                  className={`box-figure${changed.current[s.id] === f[s.id].figure ? ' is-changed' : ''}`}
                >
                  <span className="fig-full">{f[s.id].figure}</span>
                  <span className="fig-short" aria-hidden="true">
                    {f[s.id].short}
                  </span>
                </span>
                <span className="box-sub">{f[s.id].sub}</span>
                {state && (state.attention > 0 || state.done) && (
                  <span className="box-state">
                    {state.attention > 0 ? (
                      <mark>{state.attention} to explain</mark>
                    ) : (
                      <>
                        <Icon name="check" />
                        <span className="visually-hidden">Answered</span>
                      </>
                    )}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
