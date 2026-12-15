import { useId, useState } from 'react';
import { isOrdered, type Project, type Range } from '@deadweight/engine';
import { cpiYears, defaultDiscountRate, referenceRate } from '../data';
import { percent } from '../format';
import { NumberInput, Question, Segmented } from './fields';
import { Icon } from './Icon';

interface Props {
  project: Project;
  onChange: (patch: Partial<Project>) => void;
  onClose: () => void;
}

type RateChoice = 'social' | 'central' | 'custom';

const same = (a: Range, b: Range) => a.low === b.low && a.central === b.central && a.high === b.high;
const centralRate: Range = { low: referenceRate, central: referenceRate, high: referenceRate };

export function Settings({ project, onChange, onClose }: Props) {
  const yearId = useId();
  const r = project.discountRate;
  const derived: RateChoice = same(r, defaultDiscountRate) ? 'social' : same(r, centralRate) ? 'central' : 'custom';
  const [choice, setChoice] = useState<RateChoice>(derived);

  const choose = (c: RateChoice) => {
    setChoice(c);
    if (c === 'social') onChange({ discountRate: { ...defaultDiscountRate } });
    if (c === 'central') onChange({ discountRate: { ...centralRate } });
  };

  return (
    <section className="settings" aria-labelledby="settings-h">
      <header className="settings-head">
        <h2 id="settings-h" tabIndex={-1}>
          Settings
        </h2>
        <button type="button" className="icon-button" aria-label="Close settings" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      <Question
        legend="Discount rate"
        hint="Value in later years counts for less than value now. The rate says how much less each year, after inflation."
        term={{
          name: 'Treasury Board guidance',
          text: `The Cost-Benefit Analysis Guide sets a ${percent(referenceRate)} central real rate, and about 3% for some health and environmental outcomes. Deadweight always shows the ratio at ${percent(referenceRate)} too.`,
        }}
      >
        <Segmented
          legend="Discount rate"
          hideLegend
          options={[
            {
              value: 'social',
              label: `${percent(defaultDiscountRate.central)}, tested from ${percent(defaultDiscountRate.low)} to ${percent(defaultDiscountRate.high)}`,
            },
            { value: 'central', label: `${percent(referenceRate)} only` },
            { value: 'custom', label: 'My own' },
          ]}
          value={choice}
          onChange={choose}
        />
        {choice === 'custom' && (
          <div className="exact">
            {(['low', 'central', 'high'] as const).map((end) => (
              <label key={end} className="exact-field">
                <span>{end === 'low' ? 'Lowest' : end === 'central' ? 'Central' : 'Highest'}</span>
                <NumberInput format="percent" size="sm" max={1} value={r[end]} onChange={(v) => onChange({ discountRate: { ...r, [end]: v } })} />
              </label>
            ))}
            {!isOrdered(r) && (
              <p className="pen-note" role="alert">
                The lowest rate must be at most the central rate, and the highest at least that.
              </p>
            )}
          </div>
        )}
      </Question>
      <Question
        label="Price year"
        htmlFor={yearId}
        hint={`Every dollar figure is converted to ${project.priceYear} prices with Statistics Canada’s Consumer Price Index.`}
      >
        <select id={yearId} className="input select" value={project.priceYear} onChange={(e) => onChange({ priceYear: Number(e.target.value) })}>
          {cpiYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </Question>
    </section>
  );
}
