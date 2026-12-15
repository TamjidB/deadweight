import { useEffect, useId, useState } from 'react';
import { ADJUSTMENTS, type Adjustment, type AdjustmentWaterfall, type Outcome, type Project } from '@deadweight/engine';
import { money, percent } from '../format';
import { outcomeCode, stakeholderName } from '../model';
import { ADJUSTMENT_PLAIN } from '../plain';
import { Estimate, Question, TextArea } from './fields';
import { Icon } from './Icon';

const PICKS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75] as const;

interface Props {
  project: Project;
  waterfall: AdjustmentWaterfall;
  /** Open outcome rows, keyed `anyway:<id>` so this step and step 3 open independently. */
  open: ReadonlySet<string>;
  onToggle: (key: string, open?: boolean) => void;
  onChange: (patch: Partial<Project>) => void;
}

export const anywayKey = (id: string): string => `anyway:${id}`;

/** Matches the engine's checks: 0% is a claim, except drop-off on something that lasts a year. */
const isClaim = (o: Outcome, adj: Adjustment): boolean => o[adj].central === 0 && (adj !== 'dropOff' || o.duration.central > 1);

/** Drop-off only applies to something that lasts more than a year. */
const fades = (o: Outcome, adj: Adjustment): boolean => adj !== 'dropOff' || o.duration.central > 1 || o.duration.high > 1;

/** Answers of 0% that still have no reason. */
export const toExplain = (o: Outcome): Adjustment[] => ADJUSTMENTS.filter((adj) => isClaim(o, adj) && !(o.rationale?.[adj] ?? '').trim());

export function StepAnyway({ project, waterfall, open, onToggle, onChange }: Props) {
  const patchOutcome = (id: string, p: Partial<Outcome>) =>
    onChange({ outcomes: project.outcomes.map((o) => (o.id === id ? { ...o, ...p } : o)) });
  const valued = project.outcomes.filter((o) => o.proxy);
  const unvalued = project.outcomes.filter((o) => !o.proxy);

  // On arrival, open the first outcome with something to explain, or else the first one, so the questions are in view.
  useEffect(() => {
    const first = valued.find((o) => toExplain(o).length > 0) ?? valued[0];
    if (first) onToggle(anywayKey(first.id), true);
  }, []);

  return (
    <>
      <p className="step-lede">
        Not all of the change is the program’s doing. These four questions take away the share that isn’t. Any answer can be 0%, but 0% is a
        claim, so say why.
      </p>
      {valued.length === 0 && <p className="empty">Give an outcome a dollar value in step 3 and its questions will appear here.</p>}
      {valued.length > 0 && (
        <ol className="outcome-list">
          {valued.map((o) => (
            <li key={o.id}>
              <AnywayOutcome
                project={project}
                outcome={o}
                values={waterfall.byOutcome[o.id]}
                isOpen={open.has(anywayKey(o.id))}
                onToggle={() => onToggle(anywayKey(o.id))}
                onChange={(p) => patchOutcome(o.id, p)}
              />
            </li>
          ))}
        </ol>
      )}
      {unvalued.length > 0 && (
        <p className="q-hint">
          Reported, not valued, so nothing to take away:{' '}
          {unvalued.map((o) => `${outcomeCode(project, o.id)} ${o.outcome.trim() || 'Untitled outcome'}`).join('; ')}.
        </p>
      )}
    </>
  );
}

function AnywayOutcome({
  project,
  outcome: o,
  values,
  isOpen,
  onToggle,
  onChange,
}: {
  project: Project;
  outcome: Outcome;
  values: { before: number; after: number } | undefined;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (p: Partial<Outcome>) => void;
}) {
  const bodyId = useId();
  const pending = toExplain(o).length;
  return (
    <article className={`outcome${isOpen ? ' is-open' : ''}`} id={`outcome-${o.id}`} aria-labelledby={`${bodyId}-h`}>
      <h3 className="outcome-head" id={`${bodyId}-h`}>
        <button type="button" className="outcome-toggle" aria-expanded={isOpen} aria-controls={bodyId} onClick={onToggle}>
          <span className="code">{outcomeCode(project, o.id)}</span>
          <span className="outcome-names">
            <span className="outcome-who">{stakeholderName(project, o.stakeholderId)}:</span>{' '}
            <span className="outcome-what">{o.outcome.trim() || 'Untitled outcome'}</span>
          </span>
          <span className="outcome-facts">
            {ADJUSTMENTS.map((adj) => (
              <span key={adj}>
                <span className="visually-hidden">{ADJUSTMENT_PLAIN[adj].short}: </span>
                <span className="figure">{fades(o, adj) ? percent(o[adj].central) : '−'}</span>
                {' · '}
              </span>
            ))}
            {pending > 0 ? <mark>{pending} to explain</mark> : 'nothing to explain'}
          </span>
          <Icon name="chevron" className="chevron" />
        </button>
      </h3>
      {isOpen && (
        <div className="outcome-body" id={bodyId}>
          {ADJUSTMENTS.map((adj) => (
            <AdjustmentQuestion key={adj} outcome={o} adjustment={adj} onChange={onChange} />
          ))}
          {values && values.before > 0 && (
            <div className="outcome-foot">
              <p>
                <span className="figure">{money(values.before)}</span> before these answers, <span className="figure">{money(values.after)}</span>{' '}
                after.
              </p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function AdjustmentQuestion({
  outcome: o,
  adjustment: adj,
  onChange,
}: {
  outcome: Outcome;
  adjustment: Adjustment;
  onChange: (p: Partial<Outcome>) => void;
}) {
  const copy = ADJUSTMENT_PLAIN[adj];
  const reasonId = useId();
  const reason = o.rationale?.[adj] ?? '';
  const [reasonOpen, setReasonOpen] = useState(reason.trim().length > 0);
  const range = o[adj];

  if (!fades(o, adj)) {
    return (
      <Question legend={copy.question} term={copy.term}>
        <p className="q-hint">It lasts one year, so there is nothing to fade.</p>
      </Question>
    );
  }

  const isZero = isClaim(o, adj);
  const needsReason = isZero && reason.trim().length === 0;
  const setReason = (text: string) => onChange({ rationale: { ...o.rationale, [adj]: text } });

  return (
    <Question legend={copy.question} term={copy.term} className={needsReason ? 'needs-answer' : undefined}>
      <Estimate kind="fraction" name={copy.short} label={copy.question} picks={PICKS} value={range} onChange={(r) => onChange({ [adj]: r })} />
      {isZero || reasonOpen ? (
        <div className="reason">
          <label className="field-label" htmlFor={reasonId}>
            {isZero ? (
              needsReason ? (
                <mark>{copy.zero} Why?</mark>
              ) : (
                <>{copy.zero} Why?</>
              )
            ) : (
              'Why this figure?'
            )}
          </label>
          <TextArea id={reasonId} grow value={reason} onChange={setReason} placeholder="Evidence, a comparison, or what stakeholders told you" />
        </div>
      ) : (
        <button type="button" className="text-button" onClick={() => setReasonOpen(true)}>
          Add a reason
        </button>
      )}
    </Question>
  );
}
