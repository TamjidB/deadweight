import { useId, useMemo, useState } from 'react';
import type { Proxy } from '@deadweight/engine';
import { figureAreas, proxyLibrary, type LibraryProxy } from '../data';
import {
  WEEKS_PER_YEAR,
  assistanceNote,
  figureMoney,
  incomeGain,
  incomeProxy,
  libraryEntry,
  rentGap,
  rentPlace,
  rentProxy,
  searchFigures,
  suggestFigures,
} from '../figures';
import { money, percent, plural } from '../format';
import { NumberInput } from './fields';

/** Search, suggestions for the outcome as written, and the full list by area. */
export function FigureFinder({
  outcome,
  selectedId,
  onPick,
}: {
  outcome: string;
  selectedId?: string;
  onPick: (entry: LibraryProxy) => void;
}) {
  const [query, setQuery] = useState('');
  const [browse, setBrowse] = useState(false);
  const searchId = useId();
  const suggested = useMemo(() => suggestFigures(outcome), [outcome]);
  const found = useMemo(() => searchFigures(query), [query]);
  const typed = query.trim();

  return (
    <div className="finder">
      <div className="field">
        <label className="field-label" htmlFor={searchId}>
          Search {proxyLibrary.length} published figures
        </label>
        <input
          id={searchId}
          type="search"
          className="input input-wide"
          value={query}
          placeholder="Emergency, shelter, rent, custody, wage…"
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {typed ? (
        <>
          <p className="finder-status" role="status">
            {found.length ? `${plural(found.length, 'figure')} ${found.length === 1 ? 'matches' : 'match'}.` : `Nothing matches “${typed}”. Try a shorter word, or browse them all.`}
          </p>
          {found.length > 0 && <FigureList entries={found} selectedId={selectedId} onPick={onPick} />}
        </>
      ) : (
        suggested.length > 0 && (
          <div>
            <p className="figure-group">Suggested for “{outcome.trim()}”</p>
            <FigureList entries={suggested} selectedId={selectedId} onPick={onPick} />
          </div>
        )
      )}

      <div>
        <button type="button" className="text-button" aria-expanded={browse} onClick={() => setBrowse(!browse)}>
          {browse ? 'Hide the full list' : `Browse all ${proxyLibrary.length} figures`}
        </button>
        {browse &&
          Object.entries(figureAreas).map(([area, label]) => {
            const entries = proxyLibrary.filter((e) => e.area === area);
            return entries.length ? (
              <div key={area}>
                <p className="figure-group">{label}</p>
                <FigureList entries={entries} selectedId={selectedId} onPick={onPick} />
              </div>
            ) : null;
          })}
      </div>

      <p className="finder-more">
        Not listed? Look in{' '}
        <a href="https://www150.statcan.gc.ca/n1/en/type/data" target="_blank" rel="noreferrer">
          Statistics Canada’s data
        </a>{' '}
        or the{' '}
        <a href="https://globalvaluexchange.org/" target="_blank" rel="noreferrer">
          Global Value Exchange
        </a>
        , then choose “My own figure” and cite it.
      </p>
    </div>
  );
}

function FigureList({ entries, selectedId, onPick }: { entries: LibraryProxy[]; selectedId?: string; onPick: (entry: LibraryProxy) => void }) {
  return (
    <ul className="figure-list">
      {entries.map((e) => (
        <li key={e.id}>
          <button type="button" className="figure-option" aria-pressed={e.id === selectedId} onClick={() => onPick(e)}>
            <span className="figure-option-name">{e.description}</span>
            <span className="figure-option-meta">
              <span className="figure">{figureMoney(e.value.central)}</span> {e.unit} · {e.source.publisher}, {e.period}
              {e.derive && ' · you fit it to your program'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Turns a figure that isn't a yearly value yet (an hourly wage, a monthly rent) into one. */
export function FitFigure({ entry, onUse, onCancel }: { entry: LibraryProxy; onUse: (proxy: Proxy) => void; onCancel: () => void }) {
  return entry.derive === 'monthly-rent' ? (
    <RentFigure entry={entry} onUse={onUse} onCancel={onCancel} />
  ) : (
    <IncomeFigure entry={entry} onUse={onUse} onCancel={onCancel} />
  );
}

const KEPT = [0.25, 0.5, 0.75, 1];

function IncomeFigure({ entry, onUse, onCancel }: { entry: LibraryProxy; onUse: (proxy: Proxy) => void; onCancel: () => void }) {
  const [hours, setHours] = useState(20);
  const [kept, setKept] = useState(0.5);
  const hoursId = useId();
  const keptId = useId();
  const keptName = useId();
  const gain = incomeGain(entry, { hoursPerWeek: hours, kept });
  const assistance = libraryEntry('social-assistance-ontario-single');

  return (
    <div className="fit">
      <p className="fit-lead">
        <strong>{entry.description}</strong>: <span className="figure">{figureMoney(entry.value.central)}</span> an hour ({entry.source.publisher},{' '}
        {entry.period}). A wage isn’t a yearly gain yet. Two answers turn it into one.
      </p>
      <div className="field">
        <label className="field-label" htmlFor={hoursId}>
          Hours of paid work a week
        </label>
        <NumberInput id={hoursId} value={hours} max={80} suffix="hours" onChange={setHours} />
      </div>
      <div className="field">
        <span className="field-label" id={keptId}>
          Share of pay they keep after taxes and lost income support
        </span>
        <div className="picks" role="radiogroup" aria-labelledby={keptId}>
          {KEPT.map((k) => (
            <label key={k} className="pick">
              <input type="radio" name={keptName} checked={kept === k} onChange={() => setKept(k)} />
              <span>{percent(k)}</span>
            </label>
          ))}
        </div>
        {assistance && (
          <p className="q-hint fit-hint">
            Someone leaving social assistance loses some of it as they earn. {assistanceNote(assistance)}
          </p>
        )}
      </div>
      <p className="fit-sum">
        <span className="figure">{figureMoney(entry.value.central)}</span> × <span className="figure">{hours}</span> hours ×{' '}
        <span className="figure">{WEEKS_PER_YEAR}</span> weeks × <span className="figure">{percent(kept)}</span> kept ={' '}
        <strong>
          <span className="figure">{money(gain)}</span> a person a year
        </strong>
      </p>
      <div className="fit-actions">
        <button
          type="button"
          className="button button-primary"
          disabled={gain <= 0}
          onClick={() => onUse(incomeProxy(entry, { hoursPerWeek: hours, kept }, assistance))}
        >
          Use {money(gain)} a year
        </button>
        <button type="button" className="text-button" onClick={onCancel}>
          Choose another figure
        </button>
      </div>
    </div>
  );
}

function RentFigure({ entry, onUse, onCancel }: { entry: LibraryProxy; onUse: (proxy: Proxy) => void; onCancel: () => void }) {
  const [paid, setPaid] = useState(0);
  const paidId = useId();
  const gap = rentGap(entry, paid);

  return (
    <div className="fit">
      <p className="fit-lead">
        <strong>{entry.description}</strong>: <span className="figure">{money(entry.value.central)}</span> a month ({entry.source.publisher},{' '}
        {entry.period}). The value to your tenants is the gap between this and what they pay, not the rent itself.
      </p>
      <div className="field">
        <label className="field-label" htmlFor={paidId}>
          Rent your tenants pay a month
        </label>
        <NumberInput id={paidId} format="money" value={paid} onChange={setPaid} />
      </div>
      {paid > 0 && (
        <p className="fit-sum">
          {gap > 0 ? (
            <>
              (<span className="figure">{money(entry.value.central)}</span> − <span className="figure">{money(paid)}</span>) ×{' '}
              <span className="figure">12</span> months ={' '}
              <strong>
                <span className="figure">{money(gap)}</span> a household a year
              </strong>
            </>
          ) : (
            `Your tenants pay at least the average in ${rentPlace(entry)}, so there’s no gap to count.`
          )}
        </p>
      )}
      <div className="fit-actions">
        <button type="button" className="button button-primary" disabled={paid <= 0 || gap <= 0} onClick={() => onUse(rentProxy(entry, paid))}>
          {paid > 0 && gap > 0 ? `Use ${money(gap)} a year` : 'Enter the rent first'}
        </button>
        <button type="button" className="text-button" onClick={onCancel}>
          Choose another figure
        </button>
      </div>
    </div>
  );
}
