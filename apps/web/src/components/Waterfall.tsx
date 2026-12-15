import type { ReactNode } from 'react';
import type { AdjustmentWaterfall } from '@deadweight/engine';
import { money } from '../format';
import { ADJUSTMENT_PLAIN } from '../plain';

interface Props {
  waterfall: AdjustmentWaterfall;
  inputsTotal: number;
}

const pct = (v: number, max: number): string => `${(Math.max(0, v) / max) * 100}%`;

/**
 * A bridge from what the outcomes would be worth if the program caused all of it, through what each
 * adjustment takes away, to what is counted. A dashed line marks what was put in.
 */
export function Waterfall({ waterfall: w, inputsTotal }: Props) {
  const max = Math.max(w.before, inputsTotal) || 1;
  const refX = (inputsTotal / max) * 100;
  const refAlign = refX > 72 ? 'end' : refX < 18 ? 'start' : 'middle';

  return (
    <figure className="chart waterfall">
      <div className="chart-rows" role="list">
        <div className="chart-row chart-ref-row" aria-hidden="true">
          <span />
          <span className="chart-plot">
            {inputsTotal > 0 && (
              <span className={`ref-label ref-${refAlign}`} style={{ left: `${refX}%` }}>
                Put in <span className="figure">{money(inputsTotal)}</span>
              </span>
            )}
          </span>
          <span />
        </div>
        <Row label="If the program caused all of it" value={money(w.before)} refX={inputsTotal > 0 ? refX : undefined}>
          <span className="bar bar-solid" style={{ left: 0, width: pct(w.before, max) }} />
        </Row>
        {w.steps.map((s) => (
          <Row
            key={s.adjustment}
            label={`Minus: ${ADJUSTMENT_PLAIN[s.adjustment].short.toLowerCase()}`}
            value={s.removed > 0.5 ? `− ${money(s.removed)}` : money(0)}
            refX={inputsTotal > 0 ? refX : undefined}
            quiet
          >
            {s.removed > 0.5 && <span className="bar bar-removed" style={{ left: pct(s.after, max), width: pct(s.removed, max) }} />}
          </Row>
        ))}
        <Row label="Counted" value={money(w.after)} refX={inputsTotal > 0 ? refX : undefined} strong>
          <span className="bar bar-solid" style={{ left: 0, width: pct(w.after, max) }} />
        </Row>
      </div>
      <figcaption>
        Present values in today’s dollars, central assumptions. The outlined bars are value the program can’t claim. The dashed line is what
        the program costs: counted value past it is a return.
      </figcaption>
    </figure>
  );
}

function Row({
  label,
  value,
  refX,
  children,
  quiet,
  strong,
}: {
  label: string;
  value: string;
  refX?: number;
  children: ReactNode;
  quiet?: boolean;
  strong?: boolean;
}) {
  return (
    <div className={`chart-row${quiet ? ' is-quiet' : ''}${strong ? ' is-strong' : ''}`} role="listitem">
      <span className="chart-label">{label}</span>
      <span className="chart-plot" aria-hidden="true">
        {children}
        {refX !== undefined && <span className="ref-line" style={{ left: `${refX}%` }} />}
      </span>
      <span className="chart-value">{value}</span>
    </div>
  );
}
