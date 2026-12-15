import { useId, useState } from 'react';
import { cpiFactor, type AdjustmentWaterfall, type Outcome, type Project, type Proxy, type QolDomain } from '@deadweight/engine';
import { cpiYears, ctx, qolDomains, type LibraryProxy } from '../data';
import { libraryEntry, projectProxy } from '../figures';
import { count, money } from '../format';
import { blankOutcome, outcomeCode, stakeholderName } from '../model';
import { TERMS } from '../plain';
import { Estimate, Question, Segmented, TextArea, TextInput } from './fields';
import { FigureFinder, FitFigure } from './FigureFinder';
import { Icon } from './Icon';

interface Props {
  project: Project;
  waterfall: AdjustmentWaterfall;
  open: ReadonlySet<string>;
  onToggle: (id: string, open?: boolean) => void;
  onChange: (patch: Partial<Project>) => void;
}

/** The one-line summary of an outcome: figures in the figure face, words in the text face. */
export function OutcomeFacts({ outcome: o }: { outcome: Outcome }) {
  const n = Math.round(o.duration.central);
  return (
    <span className="outcome-facts">
      <span className="figure">{count(o.quantity.central)}</span> a year · <span className="figure">{n}</span> {n === 1 ? 'year' : 'years'} ·{' '}
      {o.proxy ? (
        <>
          <span className="figure">{money(o.proxy.value.central)}</span> {o.proxy.unit}
        </>
      ) : (
        'reported, not valued'
      )}
    </span>
  );
}

export function StepWhat({ project, waterfall, open, onToggle, onChange }: Props) {
  const patchOutcome = (id: string, p: Partial<Outcome>) =>
    onChange({ outcomes: project.outcomes.map((o) => (o.id === id ? { ...o, ...p } : o)) });

  return (
    <>
      <p className="step-lede">
        For each group, what changes in their lives? Write it from their side, then say how many, for how long, and what a year of it is
        worth.
      </p>
      <ol className="outcome-list">
        {project.outcomes.map((o) => (
          <li key={o.id}>
            <OutcomeEditor
              project={project}
              outcome={o}
              worth={waterfall.byOutcome[o.id]?.before}
              isOpen={open.has(o.id)}
              onToggle={() => onToggle(o.id)}
              onChange={(p) => patchOutcome(o.id, p)}
              onRemove={
                project.outcomes.length > 1 ? () => onChange({ outcomes: project.outcomes.filter((x) => x.id !== o.id) }) : undefined
              }
            />
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="button button-quiet"
        onClick={() => {
          const first = project.stakeholders[0];
          if (!first) return;
          const o = blankOutcome(first.id);
          onChange({ outcomes: [...project.outcomes, o] });
          onToggle(o.id, true);
        }}
      >
        <Icon name="plus" />
        Add an outcome
      </button>
    </>
  );
}

interface EditorProps {
  project: Project;
  outcome: Outcome;
  worth?: number;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (p: Partial<Outcome>) => void;
  onRemove?: () => void;
}

function OutcomeEditor({ project, outcome: o, worth, isOpen, onToggle, onChange, onRemove }: EditorProps) {
  const bodyId = useId();
  const whoId = useId();
  const whatId = useId();
  const indicatorId = useId();
  const qtyId = useId();
  const durId = useId();
  const code = outcomeCode(project, o.id);

  return (
    <article className={`outcome${isOpen ? ' is-open' : ''}`} id={`outcome-${o.id}`} aria-labelledby={`${bodyId}-h`}>
      <h3 className="outcome-head" id={`${bodyId}-h`}>
        <button type="button" className="outcome-toggle" aria-expanded={isOpen} aria-controls={bodyId} onClick={onToggle}>
          <span className="code">{code}</span>
          <span className="outcome-names">
            <span className="outcome-who">{stakeholderName(project, o.stakeholderId)}:</span>{' '}
            <span className="outcome-what">{o.outcome.trim() || 'New outcome'}</span>
          </span>
          <OutcomeFacts outcome={o} />
          <Icon name="chevron" className="chevron" />
        </button>
      </h3>

      {isOpen && (
        <div className="outcome-body" id={bodyId}>
          <Question label="Who experiences it?" htmlFor={whoId}>
            <select id={whoId} className="input select" value={o.stakeholderId} onChange={(e) => onChange({ stakeholderId: e.target.value })}>
              {project.stakeholders.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name.trim() || 'Unnamed group'}
                </option>
              ))}
            </select>
          </Question>
          <Question label="What changes for them?" htmlFor={whatId} term={TERMS.outcome}>
            <TextInput id={whatId} wide value={o.outcome} placeholder="Feel safe and settled at home" onChange={(outcome) => onChange({ outcome })} />
          </Question>
          <Question label="How will you know it happened?" htmlFor={indicatorId} term={TERMS.indicator}>
            <TextInput
              id={indicatorId}
              wide
              value={o.indicator}
              placeholder="Tenants who say they feel safe at home in the exit survey"
              onChange={(indicator) => onChange({ indicator })}
            />
          </Question>
          <Question
            label="How many experience it each year?"
            htmlFor={qtyId}
            hint={countHint(o)}
            term={TERMS.quantity}
          >
            <Estimate kind="count" inputId={qtyId} name="How many" unit="a year" value={o.quantity} onChange={(quantity) => onChange({ quantity })} />
          </Question>
          <Question label="How many years does it last?" htmlFor={durId} term={TERMS.duration}>
            <Estimate kind="years" inputId={durId} name="Years" value={o.duration} onChange={(duration) => onChange({ duration })} />
          </Question>
          <ProxyQuestion project={project} outcome={o} onChange={onChange} />

          <details className="more">
            <summary>
              <Icon name="chevron" className="chevron" />
              More detail
            </summary>
            <div className="more-body">
              <label className="field">
                <span className="field-label">Where does the evidence for it come from?</span>
                <TextInput value={o.indicatorSource} onChange={(indicatorSource) => onChange({ indicatorSource })} />
              </label>
              <label className="field">
                <span className="field-label">Canada’s Quality of Life Framework domain</span>
                <select
                  className="input select"
                  value={o.qolDomain ?? ''}
                  onChange={(e) => onChange({ qolDomain: (e.target.value || undefined) as QolDomain | undefined })}
                >
                  <option value="">None</option>
                  {qolDomains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>

          <footer className="outcome-foot">
            {worth !== undefined && o.proxy && (
              <p>
                Worth <span className="figure">{money(worth)}</span> if the program caused all of it. Step 4 takes away what it didn’t.
              </p>
            )}
            {onRemove && (
              <button type="button" className="text-button" onClick={onRemove}>
                Remove {code}
              </button>
            )}
          </footer>
        </div>
      )}
    </article>
  );
}

type ProxyMode = 'library' | 'own' | 'none';

const ownProxy = (project: Project, from?: Proxy | null): Proxy => ({
  description: from?.description ?? '',
  unit: from?.unit ?? 'per person',
  value: from ? { ...from.value } : { low: 0, central: 0, high: 0 },
  priceYear: from?.priceYear ?? project.priceYear,
  source: from ? { ...from.source } : { title: '' },
  caveat: from?.caveat,
});

/** The quantity has to count what the dollar figure is priced per, or the value is off by a mile. */
function countHint(o: Outcome): string {
  if (!o.proxy) return 'People, days or visits.';
  const lib = libraryEntry(o.proxy.libraryId);
  return lib ? `Count ${lib.counts}, to match the dollar figure.` : `Count it the way the dollar figure is priced: ${o.proxy.unit}.`;
}

function ProxyQuestion({ project, outcome: o, onChange }: { project: Project; outcome: Outcome; onChange: (p: Partial<Outcome>) => void }) {
  const [mode, setMode] = useState<ProxyMode>(o.proxy === null ? 'none' : o.proxy.libraryId ? 'library' : 'own');
  const valueId = useId();
  const factor = o.proxy ? cpiFactor(o.proxy.priceYear, project.priceYear, ctx.cpi) : null;
  const lib = libraryEntry(o.proxy?.libraryId);
  const [browsing, setBrowsing] = useState(false);
  const [fitting, setFitting] = useState<LibraryProxy | null>(null);
  const patchProxy = (p: Partial<Proxy>) => o.proxy && onChange({ proxy: { ...o.proxy, ...p, libraryId: undefined } });

  const choose = (m: ProxyMode) => {
    setMode(m);
    setFitting(null);
    if (m === 'none') onChange({ proxy: null });
    if (m === 'own') onChange({ proxy: ownProxy(project, o.proxy) });
    if (m === 'library' && !o.proxy?.libraryId) onChange({ proxy: null });
  };
  const pick = (entry: LibraryProxy) => {
    if (entry.derive) return setFitting(entry);
    setFitting(null);
    setBrowsing(false);
    onChange({ proxy: projectProxy(entry) });
  };
  const useFitted = (proxy: Proxy) => {
    setFitting(null);
    setBrowsing(false);
    setMode('own');
    onChange({ proxy });
  };

  return (
    <Question legend="What is each one worth, for a year?" term={TERMS.proxy}>
      <Segmented
        legend="Where the dollar figure comes from"
        hideLegend
        options={[
          { value: 'library', label: 'A published figure' },
          { value: 'own', label: 'My own figure' },
          { value: 'none', label: 'No dollar value' },
        ]}
        value={mode}
        onChange={choose}
      />

      {mode === 'library' && (
        <div className="proxy">
          {fitting ? (
            <FitFigure entry={fitting} onUse={useFitted} onCancel={() => setFitting(null)} />
          ) : o.proxy && lib && !browsing ? (
            <div className="citation">
              <p className="citation-name">{o.proxy.description}</p>
              <p>
                <span className="figure">{money(o.proxy.value.central)}</span> {o.proxy.unit}, {lib.period ?? o.proxy.priceYear}.
                {factor !== null && factor !== 1 && (
                  <>
                    {' '}
                    In {project.priceYear} dollars: <span className="figure">{money(o.proxy.value.central * factor)}</span>.
                  </>
                )}
                {o.proxy.value.low !== o.proxy.value.high && (
                  <>
                    {' '}
                    Tested from {money(o.proxy.value.low)} to {money(o.proxy.value.high)}.
                  </>
                )}
              </p>
              <p className="cite">
                {o.proxy.source.url ? (
                  <a href={o.proxy.source.url} target="_blank" rel="noreferrer">
                    {o.proxy.source.publisher ? `${o.proxy.source.publisher}, ` : ''}
                    {o.proxy.source.title}
                  </a>
                ) : (
                  o.proxy.source.title
                )}
                {o.proxy.source.table && `, Table ${o.proxy.source.table}`}
                {o.proxy.source.licence && `. ${o.proxy.source.licence}`}.
              </p>
              {o.proxy.caveat && <p className="caveat">{o.proxy.caveat}</p>}
              <p className="count-check">
                “How many experience it each year?” should count {lib.counts}: now <span className="figure">{count(o.quantity.central)}</span> a year.
              </p>
              <div className="citation-actions">
                <button type="button" className="text-button" onClick={() => setBrowsing(true)}>
                  Choose another figure
                </button>
                <button type="button" className="text-button" onClick={() => choose('own')}>
                  Adjust it as my own figure
                </button>
              </div>
            </div>
          ) : (
            <FigureFinder outcome={o.outcome} selectedId={o.proxy?.libraryId} onPick={pick} />
          )}
        </div>
      )}

      {mode === 'own' && o.proxy && (
        <div className="proxy proxy-own">
          <label className="field">
            <span className="field-label">What the figure is</span>
            <TextInput value={o.proxy.description} placeholder="Average cost of an emergency visit" onChange={(description) => patchProxy({ description })} />
          </label>
          <div className="field-row">
            <div className="field">
              <label className="field-label" htmlFor={valueId}>
                Dollars
              </label>
              <Estimate kind="money" inputId={valueId} name="Dollars" value={o.proxy.value} onChange={(value) => patchProxy({ value })} />
            </div>
            <label className="field field-narrow">
              <span className="field-label">For each</span>
              <TextInput value={o.proxy.unit} placeholder="per visit" onChange={(unit) => patchProxy({ unit })} />
            </label>
            <label className="field field-narrow">
              <span className="field-label">In the prices of</span>
              <select className="input select" value={o.proxy.priceYear} onChange={(e) => patchProxy({ priceYear: Number(e.target.value) })}>
                {cpiYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {factor !== null && factor !== 1 && o.proxy.value.central > 0 && (
            <p className="q-hint">
              {money(o.proxy.value.central)} in {o.proxy.priceYear} is {money(o.proxy.value.central * factor)} in {project.priceYear} dollars.
            </p>
          )}
          <div className="field-row">
            <label className="field">
              <span className="field-label">Source</span>
              <TextInput
                value={o.proxy.source.title}
                placeholder="Report, table or study"
                onChange={(title) => patchProxy({ source: { ...o.proxy!.source, title } })}
              />
            </label>
            <label className="field">
              <span className="field-label">Link</span>
              <TextInput value={o.proxy.source.url} placeholder="https://" onChange={(url) => patchProxy({ source: { ...o.proxy!.source, url } })} />
            </label>
          </div>
          <label className="field">
            <span className="field-label">Why this figure</span>
            <TextArea
              grow
              value={o.proxy.caveat}
              placeholder="What it leaves out, or why you adjusted it"
              onChange={(caveat) => patchProxy({ caveat })}
            />
          </label>
        </div>
      )}

      {mode === 'none' && (
        <p className="q-hint">
          It will be listed beside the ratio as reported but not valued. Use this when no dollar figure would be honest, as with feeling safe
          or belonging.
        </p>
      )}
    </Question>
  );
}
