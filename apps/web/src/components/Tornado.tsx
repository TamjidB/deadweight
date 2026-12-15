import type { Project, SensitivityItem } from '@deadweight/engine';
import { assumptionLabel, outcomeCode } from '../model';

interface Props {
  project: Project;
  items: SensitivityItem[];
  central: number;
}

const two = (v: number): string => v.toFixed(2);

/** One-at-a-time sensitivity: the ratio as each assumption moves across its range, everything else central. */
export function Tornado({ project, items, central }: Props) {
  const values = items.flatMap((i) => [i.ratioAtLow, i.ratioAtHigh]).concat([1, central]);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo) * 0.04 || 0.5;
  const min = lo - pad;
  const span = hi + pad - min;
  const x = (v: number) => ((v - min) / span) * 100;
  const oneX = x(1);
  const nowX = x(central);
  const close = Math.abs(oneX - nowX) < 14;

  return (
    <figure className="chart tornado">
      <div className="chart-rows" role="list">
        <div className="chart-row chart-ref-row" aria-hidden="true">
          <span />
          <span className="chart-plot">
            <span className={`ref-label ${oneX > 72 ? 'ref-end' : oneX < 18 ? 'ref-start' : 'ref-middle'}`} style={{ left: `${oneX}%` }}>
              {close ? (
                <>
                  <span className="figure">1 : 1</span> · now <span className="figure">{two(central)}</span>
                </>
              ) : (
                <span className="figure">1 : 1</span>
              )}
            </span>
            {!close && (
              <span className={`ref-label ref-now ${nowX > 72 ? 'ref-end' : nowX < 18 ? 'ref-start' : 'ref-middle'}`} style={{ left: `${nowX}%` }}>
                Now <span className="figure">{two(central)}</span>
              </span>
            )}
          </span>
          <span />
        </div>
        {items.map((i) => {
          const a = Math.min(i.ratioAtLow, i.ratioAtHigh);
          const b = Math.max(i.ratioAtLow, i.ratioAtHigh);
          const code = i.ref.kind === 'outcome' ? `${outcomeCode(project, i.ref.outcomeId)} ` : '';
          return (
            <div key={i.label} className="chart-row" role="listitem">
              <span className="chart-label">
                {code}
                {assumptionLabel(project, i.ref)}
              </span>
              <span className="chart-plot" aria-hidden="true">
                <span className="bar bar-solid bar-thin" style={{ left: `${x(a)}%`, width: `${x(b) - x(a)}%` }} />
                <span className="ref-line" style={{ left: `${oneX}%` }} />
                <span className="now-line" style={{ left: `${nowX}%` }} />
              </span>
              <span className="chart-value chart-value-words">
                <span className="figure">{two(a)}</span> to <span className="figure">{two(b)}</span>
              </span>
            </div>
          );
        })}
      </div>
      <figcaption>
        The ratio when one assumption moves from the low to the high end of its range and everything else stays central. The dashed line is
        1 : 1; the solid line is the ratio now.
      </figcaption>
    </figure>
  );
}
