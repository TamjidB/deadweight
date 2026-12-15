import { useEffect, useState } from 'react';
import type { AdjustmentWaterfall, Analysis, Problem, Project } from '@deadweight/engine';
import { cents, money, percent, plural, ratio } from '../format';
import { assumptionLabel, breakevenSentence, checksFirst, formatParam, outcomeCode, outcomeName, projectName, type FirstKind, type Target } from '../model';
import { TERMS } from '../plain';
import { Icon } from './Icon';
import { Tornado } from './Tornado';
import { Waterfall } from './Waterfall';

interface Props {
  project: Project;
  analysis: Analysis;
  waterfall: AdjustmentWaterfall;
  problems: Problem[];
  onGo: (target: Target) => void;
  onSave: () => void;
  onCsv: () => void;
  onSettings: () => void;
}

/** The plain-language summary, as sentences. */
export function summary(project: Project, a: Analysis): { lead: string; figure: string; tail: string; range: string; unvalued: string } | null {
  const r = a.central.ratio;
  if (r === null) return null;
  const verb = project.type === 'forecast' ? 'is forecast to create' : 'created';
  const cons = a.conservative.ratio ?? 0;
  const opt = a.optimistic.ratio ?? 0;
  const refRatio = a.atReferenceRate.ratio ?? 0;
  const n = a.notValued.length;
  return {
    lead: `For every $1 put in, ${projectName(project)} ${verb} about `,
    figure: cents(r),
    tail: r < 1 ? ' in social value: less than it costs, on these assumptions.' : ' in social value.',
    range: `If every estimate landed at its worst end at the same time, ${cents(cons)}; at its best, ${cents(opt)}. At the Treasury Board’s ${percent(a.referenceRate)} discount rate, ${cents(refRatio)}.`,
    unvalued: n ? `${plural(n, 'outcome')} ${n === 1 ? 'is' : 'are'} reported but not valued, so ${n === 1 ? 'it is' : 'they are'} not in this figure.` : '',
  };
}

export function summaryText(project: Project, a: Analysis): string {
  const s = summary(project, a);
  if (!s) return '';
  return [
    `${s.lead}${s.figure}${s.tail}`,
    s.range,
    s.unvalued,
    `SROI ratio ${ratio(a.central.ratio)} (${ratio(a.conservative.ratio)} to ${ratio(a.optimistic.ratio)}), ${percent(a.central.discountRate)} discount rate, ${project.priceYear} dollars. SROI ratios are not comparable across organizations.`,
  ]
    .filter(Boolean)
    .join(' ');
}

const KIND_LABEL: Record<FirstKind, string> = {
  claim: 'To explain',
  fix: 'To fix',
  report: 'To report',
  sensitive: 'Moves the ratio most',
  weight: 'Most of the value',
};

export function StepResult({ project, analysis: a, waterfall, problems, onGo, onSave, onCsv, onSettings }: Props) {
  const s = summary(project, a);
  const first = checksFirst(project, a);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText(project, a));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="result">
      {problems.length > 0 && (
        <div className="pen-box" role="alert">
          <p className="pen-title">
            <Icon name="alert" /> Fix these before relying on the result
          </p>
          <ul>
            {problems.map((p) => (
              <li key={`${p.path}${p.message}`}>
                <code>{p.path}</code> {p.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {s ? (
        <div className="verdict" aria-live="polite">
          <p className="sentence">
            {s.lead}
            <mark className="figure">{s.figure}</mark>
            {s.tail}
          </p>
          <p className="sentence-range">{s.range}</p>
          {s.unvalued && <p className="q-hint">{s.unvalued}</p>}
        </div>
      ) : (
        <p className="empty">
          Add what the program costs in step 1 to see its return.{' '}
          <button type="button" className="text-button" onClick={() => onGo({ step: 'in' })}>
            Go to step 1
          </button>
        </p>
      )}

      <div className="actions">
        {s && (
          <button type="button" className="button button-primary" onClick={copy}>
            <Icon name={copied ? 'check' : 'copy'} />
            {copied ? 'Copied' : 'Copy this summary'}
          </button>
        )}
        <button type="button" className="button" onClick={onSave}>
          <Icon name="download" />
          Save project file
        </button>
        <button type="button" className="button" onClick={onCsv}>
          <Icon name="download" />
          Impact map (CSV)
        </button>
      </div>
      <p className="visually-hidden" role="status">
        {copied ? 'Summary copied to the clipboard' : ''}
      </p>

      {waterfall.before > 0 && (
        <section className="result-section" aria-labelledby="bridge-h">
          <h3 id="bridge-h">From everything that changed to what the program caused</h3>
          <Waterfall waterfall={waterfall} inputsTotal={a.central.inputsTotal} />
        </section>
      )}

      <section className="result-section" aria-labelledby="first-h">
        <h3 id="first-h">Check these first</h3>
        {first.items.length === 0 ? (
          <p className="q-hint">Nothing stands out. Read the working before you report the ratio anyway.</p>
        ) : (
          <ol className="first-list">
            {first.items.map((c) => (
              <li key={c.key} className={`first first-${c.kind}`}>
                <p className="first-title">
                  <strong>{c.title}</strong> <span className="tag">{KIND_LABEL[c.kind]}</span>
                </p>
                {c.text && <p className="first-text">{c.text}</p>}
                {c.lines && (
                  <ul className="first-lines">
                    {c.lines.map((l) => (
                      <li key={l.label}>
                        {l.target ? (
                          <button type="button" className="text-button" onClick={() => onGo(l.target!)}>
                            {l.label}
                          </button>
                        ) : (
                          <strong>{l.label}</strong>
                        )}
                        : {l.text}
                      </li>
                    ))}
                  </ul>
                )}
                {c.target && (
                  <button type="button" className="text-button" onClick={() => onGo(c.target!)}>
                    Go to the question
                    <Icon name="arrow" />
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
        {first.more > 0 && <p className="q-hint">{plural(first.more, 'more check')} in the working below.</p>}
      </section>

      <details className="working">
        <summary>
          <Icon name="chevron" className="chevron" />
          Show the working
        </summary>
        <Working project={project} analysis={a} waterfall={waterfall} onSettings={onSettings} />
      </details>

      <p className="caution">
        <strong>{TERMS.ratio.name}.</strong> {TERMS.ratio.text} Not financial or legal advice.
      </p>
    </div>
  );
}

/** Sets the numbers in a phrase like "900 a year" in the figure face and the words in the text face. */
function FigureText({ text }: { text: string }) {
  return (
    <>
      {text.split(/([−-]?\$?[\d][\d,.]*%?)/).map((part, i) => (i % 2 ? <span key={i} className="figure">{part}</span> : part))}
    </>
  );
}

function Working({
  project,
  analysis: a,
  waterfall,
  onSettings,
}: {
  project: Project;
  analysis: Analysis;
  waterfall: AdjustmentWaterfall;
  onSettings: () => void;
}) {
  const scenarios = [
    { name: 'Conservative: every estimate at its worst end at once', r: a.conservative },
    { name: 'Central: your answers', r: a.central },
    { name: 'Optimistic: every estimate at its best end at once', r: a.optimistic },
    { name: `Central, at the Treasury Board’s ${percent(a.referenceRate)} rate`, r: a.atReferenceRate },
  ];
  const valued = a.central.outcomes.filter((r) => r.valued);
  const withBreakeven = a.breakeven.filter((b) => b.breakeven !== null);
  const others = a.checks.filter((c) => c.level !== 'claim');

  return (
    <div className="working-body">
      <section aria-labelledby="w-scen">
        <h4 id="w-scen">Scenarios</h4>
        <table className="sheet">
          <thead>
            <tr>
              <th scope="col">Scenario</th>
              <th scope="col" className="num">
                Ratio
              </th>
              <th scope="col" className="num">
                Present value
              </th>
              <th scope="col" className="num">
                Net present value
              </th>
            </tr>
          </thead>
          <tbody>
            {scenarios.map(({ name, r }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td className="num figure">{ratio(r.ratio)}</td>
                <td className="num figure">{money(r.presentValue)}</td>
                <td className="num figure">{money(r.npv)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {a.sensitivity.length > 0 && a.central.ratio !== null && (
        <section aria-labelledby="w-tornado">
          <h4 id="w-tornado">What moves the ratio most</h4>
          <Tornado project={project} items={a.sensitivity.slice(0, 8)} central={a.central.ratio} />
        </section>
      )}

      {withBreakeven.length > 0 && (
        <section aria-labelledby="w-be">
          <h4 id="w-be">How wrong before 1 : 1</h4>
          <p className="q-hint">Each assumption on its own, with everything else at your answers.</p>
          <table className="sheet">
            <thead>
              <tr>
                <th scope="col">Assumption</th>
                <th scope="col" className="num">
                  Now
                </th>
                <th scope="col">The ratio crosses 1 : 1</th>
              </tr>
            </thead>
            <tbody>
              {withBreakeven.map((b) => (
                <tr key={b.label}>
                  <th scope="row">
                    {b.ref.kind === 'outcome' && <span className="code">{outcomeCode(project, b.ref.outcomeId)}</span>} {assumptionLabel(project, b.ref)}
                  </th>
                  <td className="num">
                    <FigureText text={formatParam(project, b.ref, b.central)} />
                  </td>
                  <td>{breakevenSentence(project, b, a.central.ratio)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {a.breakeven.length > withBreakeven.length && (
            <p className="q-hint">
              {plural(a.breakeven.length - withBreakeven.length, 'other assumption')} can’t move the ratio across 1 : 1 on {a.breakeven.length - withBreakeven.length === 1 ? 'its' : 'their'} own.
            </p>
          )}
        </section>
      )}

      {valued.length > 0 && (
        <section aria-labelledby="w-out">
          <h4 id="w-out">Value by outcome</h4>
          <table className="sheet">
            <thead>
              <tr>
                <th scope="col">Outcome</th>
                <th scope="col" className="num">
                  If it caused all of it
                </th>
                <th scope="col" className="num">
                  Counted
                </th>
                <th scope="col" className="num">
                  Share
                </th>
              </tr>
            </thead>
            <tbody>
              {valued.map((r) => (
                <tr key={r.outcomeId}>
                  <th scope="row">
                    <span className="code">{outcomeCode(project, r.outcomeId)}</span> {outcomeName(project, r.outcomeId)}
                  </th>
                  <td className="num figure">{money(waterfall.byOutcome[r.outcomeId]?.before ?? 0)}</td>
                  <td className="num figure">{money(r.presentValue)}</td>
                  <td className="num figure">{percent(r.share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {a.notValued.length > 0 && (
        <section aria-labelledby="w-nv">
          <h4 id="w-nv">Reported, not valued</h4>
          <ul className="plain-list">
            {a.notValued.map((id) => (
              <li key={id}>
                <span className="code">{outcomeCode(project, id)}</span> {outcomeName(project, id)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {others.length > 0 && (
        <section aria-labelledby="w-checks">
          <h4 id="w-checks">Every other check</h4>
          <ul className="plain-list">
            {others.map((c, i) => (
              <li key={`${c.id}-${i}`}>
                <span className="tag">{c.level === 'warning' ? 'Warning' : 'Note'}</span> {c.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="w-method">
        <h4 id="w-method">How it is worked out</h4>
        <p>
          For each valued outcome, year one is how many × what each is worth × (1 − would have happened anyway) × (1 − moved elsewhere) × (1
          − down to others). Each later year fades by the drop-off. Every year is discounted at {percent(a.central.discountRate)} a year
          and added up; the ratio is that total divided by what was put in.
        </p>
        <p>
          All figures are in {project.priceYear} dollars, converted with Statistics Canada’s Consumer Price Index (Table 18-10-0005-01).
          Discount rates follow the Treasury Board of Canada Secretariat’s Cost-Benefit Analysis Guide.{' '}
          <button type="button" className="text-button" onClick={onSettings}>
            Change the discount rate or price year
          </button>
        </p>
      </section>
    </div>
  );
}
