import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  CONFIDENCE_LEVELS,
  confidenceOf,
  isAmbiguous,
  isOrdered,
  rangeFor,
  type Confidence,
  type EstimateKind,
  type Range,
} from '@deadweight/engine';
import { count, money, percent, years } from '../format';
import { CONFIDENCE_LABEL, type Term } from '../plain';

/* ---------- Question: a label, the answer, and the term of art in the margin ---------- */

interface QuestionProps {
  /** Renders a fieldset with this legend; otherwise a label for `htmlFor`. */
  legend?: ReactNode;
  label?: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  term?: Term;
  children: ReactNode;
  id?: string;
  className?: string;
}

export function Question({ legend, label, htmlFor, hint, term, children, id, className }: QuestionProps) {
  const hintId = useId();
  const body = (
    <>
      {hint && (
        <p className="q-hint" id={hintId}>
          {hint}
        </p>
      )}
      <div className="q-answer">{children}</div>
    </>
  );
  return (
    <div className={`q${className ? ` ${className}` : ''}`} id={id}>
      {legend !== undefined ? (
        <fieldset className="q-main">
          <legend className="q-label">{legend}</legend>
          {body}
        </fieldset>
      ) : (
        <div className="q-main">
          <label className="q-label" htmlFor={htmlFor}>
            {label}
          </label>
          {body}
        </div>
      )}
      {term && (
        <aside className="q-term" aria-label={`About ${term.name.toLowerCase()}`}>
          <p>
            <strong>{term.name}.</strong> {term.text}
          </p>
        </aside>
      )}
    </div>
  );
}

/* ---------- Plain inputs ---------- */

export function TextInput({
  id,
  value,
  onChange,
  placeholder,
  label,
  wide,
}: {
  id?: string;
  value: string | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Accessible name when no visible label points at this input. */
  label?: string;
  wide?: boolean;
}) {
  return (
    <input
      id={id}
      className={`input${wide ? ' input-wide' : ''}`}
      type="text"
      value={value ?? ''}
      placeholder={placeholder}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TextArea({
  id,
  value,
  onChange,
  placeholder,
  label,
  grow,
}: {
  id?: string;
  value: string | undefined;
  onChange: (v: string) => void;
  placeholder?: string;
  label?: string;
  /** Start at one line and grow with the text, so nothing is cut off. */
  grow?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!grow || !el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 3}px`;
  }, [grow, value]);
  return (
    <textarea
      ref={ref}
      id={id}
      className={`input textarea${grow ? ' textarea-grow' : ''}`}
      rows={grow ? 1 : 2}
      value={value ?? ''}
      placeholder={placeholder}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

type NumberFormat = 'number' | 'money' | 'percent';

const SCALE: Record<NumberFormat, number> = { number: 1, money: 1, percent: 100 };
const show = (v: number, scale: number): string => String(+(v * scale).toFixed(4));

/** A number input that keeps what was typed until it parses, then reports it. */
export function NumberInput({
  id,
  value,
  onChange,
  format = 'number',
  label,
  min = 0,
  max,
  step,
  suffix,
  size = 'md',
}: {
  id?: string;
  value: number;
  onChange: (v: number) => void;
  format?: NumberFormat;
  label?: string;
  min?: number;
  max?: number;
  step?: number | 'any';
  suffix?: string;
  size?: 'sm' | 'md';
}) {
  const scale = SCALE[format];
  const [text, setText] = useState(show(value, scale));

  useEffect(() => {
    const parsed = Number(text) / scale;
    if (text.trim() === '' || Math.abs(parsed - value) > 1e-9) setText(show(value, scale));
    // Resync only when the value changes from outside, not on every keystroke.
  }, [value]);

  return (
    <span className={`number number-${format} number-${size}`}>
      {format === 'money' && (
        <span className="affix affix-pre" aria-hidden="true">
          $
        </span>
      )}
      <input
        id={id}
        className="input"
        type="number"
        inputMode="decimal"
        aria-label={label}
        min={format === 'percent' ? min * 100 : min}
        max={max !== undefined ? (format === 'percent' ? max * 100 : max) : undefined}
        step={step ?? 'any'}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== '' && Number.isFinite(n)) onChange(n / scale);
        }}
      />
      {format === 'percent' && (
        <span className="affix" aria-hidden="true">
          %
        </span>
      )}
      {suffix && <span className="affix affix-word">{suffix}</span>}
    </span>
  );
}

/* ---------- Segmented choice (radio group) ---------- */

export function Segmented<T extends string>({
  legend,
  hideLegend,
  options,
  value,
  onChange,
  size = 'md',
}: {
  legend: string;
  hideLegend?: boolean;
  options: readonly { value: T; label: ReactNode }[];
  value: T | null;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
}) {
  const name = useId();
  return (
    <fieldset className={`segmented segmented-${size}`}>
      <legend className={hideLegend ? 'visually-hidden' : 'segmented-legend'}>{legend}</legend>
      <div className="segmented-options">
        {options.map((o) => (
          <label key={o.value} className="segmented-option">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ---------- Estimate: one number, how sure you are, and the range that follows ---------- */

const FORMAT: Record<EstimateKind, NumberFormat> = { count: 'number', money: 'money', years: 'number', fraction: 'percent' };

export function formatEstimate(v: number, kind: EstimateKind): string {
  if (kind === 'money') return money(v);
  if (kind === 'fraction') return percent(v);
  if (kind === 'years') return years(v);
  return count(v);
}

function rangeText(r: Range, kind: EstimateKind, unit?: string): string {
  if (r.low === r.high) return `Used as exactly ${formatEstimate(r.central, kind)}${unit ? ` ${unit}` : ''}.`;
  const lo = kind === 'years' ? String(r.low) : formatEstimate(r.low, kind);
  return `Tested from ${lo} to ${formatEstimate(r.high, kind)}${unit ? ` ${unit}` : ''}.`;
}

interface EstimateProps {
  kind: EstimateKind;
  value: Range;
  onChange: (r: Range) => void;
  /** Id for the main input, so a Question label can point at it. */
  inputId?: string;
  /** Accessible name for the main input when no label points at it. */
  label?: string;
  /** Word after the number: "people a year". */
  unit?: string;
  /** Quick picks for the central value (fractions). */
  picks?: readonly number[];
  /** Name of the estimate in the exact-range labels: "Low deadweight". */
  name: string;
}

export function Estimate({ kind, value, onChange, inputId, label, unit, picks, name }: EstimateProps) {
  const derived = confidenceOf(value, kind);
  const ambiguous = isAmbiguous(value.central, kind);
  const [chosen, setChosen] = useState<Confidence>(derived === 'custom' ? 'fairly' : derived);
  const [exactOpen, setExactOpen] = useState(false);
  const exactId = useId();
  const otherId = useId();
  const pickName = useId();

  useEffect(() => {
    if (!ambiguous && derived !== 'custom') setChosen(derived);
  }, [derived, ambiguous]);

  const level: Confidence | 'custom' = ambiguous ? chosen : derived;
  const showExact = exactOpen || level === 'custom';
  const format = FORMAT[kind];

  const setCentral = (c: number) => {
    const central = kind === 'years' ? Math.max(1, Math.round(c)) : kind === 'fraction' ? Math.min(1, Math.max(0, c)) : Math.max(0, c);
    if (level === 'custom') onChange({ low: Math.min(value.low, central), central, high: Math.max(value.high, central) });
    else onChange(rangeFor(central, level, kind));
  };
  const setLevel = (l: Confidence) => {
    setChosen(l);
    onChange(rangeFor(value.central, l, kind));
  };

  const picked = picks?.find((p) => Math.abs(p - value.central) < 1e-9);
  const [otherOpen, setOtherOpen] = useState(picks !== undefined && picked === undefined);

  return (
    <div className="estimate">
      {picks ? (
        <div className="picks" role="radiogroup" aria-label={label}>
          {picks.map((p) => (
            <label key={p} className="pick">
              <input
                type="radio"
                name={pickName}
                checked={!otherOpen && picked === p}
                onChange={() => {
                  setOtherOpen(false);
                  setCentral(p);
                }}
              />
              <span>{percent(p)}</span>
            </label>
          ))}
          <label className="pick pick-word">
            <input type="radio" name={pickName} checked={otherOpen} onChange={() => setOtherOpen(true)} />
            <span>Other</span>
          </label>
          {otherOpen && (
            <NumberInput id={otherId} label={`${name}, other value`} format="percent" max={1} value={value.central} onChange={setCentral} size="sm" />
          )}
        </div>
      ) : (
        <NumberInput
          id={inputId}
          label={label}
          format={format}
          step={kind === 'years' ? 1 : 'any'}
          min={kind === 'years' ? 1 : 0}
          value={value.central}
          onChange={setCentral}
          suffix={unit ?? (kind === 'years' ? 'years' : undefined)}
        />
      )}

      <div className="sureness">
        <Segmented
          legend="How sure are you?"
          size="sm"
          options={CONFIDENCE_LEVELS.map((l) => ({ value: l, label: CONFIDENCE_LABEL[l] }))}
          value={level === 'custom' ? null : level}
          onChange={setLevel}
        />
        <p className="range-note">
          {level === 'custom' && <span className="range-custom">Your own range. </span>}
          {rangeText(value, kind, picks || kind === 'years' ? undefined : unit)}{' '}
          {level !== 'custom' && (
            <button type="button" className="text-button" aria-expanded={showExact} aria-controls={exactId} onClick={() => setExactOpen((o) => !o)}>
              {showExact ? 'Hide exact range' : 'Set exact range'}
            </button>
          )}
        </p>
      </div>

      {showExact && (
        <div className="exact" id={exactId}>
          <label className="exact-field">
            <span>Lowest</span>
            <NumberInput
              format={format}
              size="sm"
              step={kind === 'years' ? 1 : 'any'}
              max={kind === 'fraction' ? 1 : undefined}
              value={value.low}
              onChange={(low) => onChange({ ...value, low })}
            />
          </label>
          <label className="exact-field">
            <span>Highest</span>
            <NumberInput
              format={format}
              size="sm"
              step={kind === 'years' ? 1 : 'any'}
              max={kind === 'fraction' ? 1 : undefined}
              value={value.high}
              onChange={(high) => onChange({ ...value, high })}
            />
          </label>
          {!isOrdered(value) && (
            <p className="pen-note" role="alert">
              The lowest value must be at most {formatEstimate(value.central, kind)}, and the highest at least that.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
