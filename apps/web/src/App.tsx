import { useEffect, useMemo, useRef, useState } from 'react';
import { adjustmentWaterfall, analyse, impactMapCsv, parseProject, validateProject, type Problem, type Project } from '@deadweight/engine';
import { PRODUCT_NAME, TAGLINE } from './brand';
import { ctx, exampleProject, referenceRate } from './data';
import { download, ratio, slug } from './format';
import { blankProject, stepStates, type Target } from './model';
import { STEPS, type StepId } from './plain';
import { Icon } from './components/Icon';
import { Intro } from './components/Intro';
import { Settings } from './components/Settings';
import { anywayKey, StepAnyway } from './components/StepAnyway';
import { StepIn } from './components/StepIn';
import { StepResult } from './components/StepResult';
import { StepWhat } from './components/StepWhat';
import { StepWho } from './components/StepWho';
import { Strip } from './components/Strip';

export function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [step, setStep] = useState<StepId>('in');
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [fileProblems, setFileProblems] = useState<Problem[]>([]);
  const [focusTarget, setFocusTarget] = useState<{ id: string; scroll: boolean } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const analysis = useMemo(() => (project ? analyse(project, ctx, referenceRate) : null), [project]);
  const waterfall = useMemo(() => (project ? adjustmentWaterfall(project, ctx) : null), [project]);
  const problems = useMemo(() => (project ? validateProject(project) : []), [project]);
  const states = useMemo(() => (project && analysis ? stepStates(project, analysis) : null), [project, analysis]);

  // A link to #example (or #example/result, #example/anyway, ...) opens the example at that step.
  useEffect(() => {
    const match = /^#example(?:\/(\w+))?$/.exec(window.location.hash);
    if (!match) return;
    const at = STEPS.find((s) => s.id === match[1])?.id ?? 'in';
    start(exampleProject(), at);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (!focusTarget) return;
    const el = document.getElementById(focusTarget.id);
    if (el && !focusTarget.scroll) el.focus({ preventScroll: true });
    else if (el) {
      if (focusTarget.id === 'step-heading') {
        // Keep the logic model in view when moving between steps; scroll only if the step heading is out of sight.
        const top = el.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * 0.7) document.getElementById('strip')?.scrollIntoView({ block: 'start' });
      } else el.scrollIntoView({ block: 'start' });
      const focusable = el.matches('[tabindex="-1"]') ? el : el.querySelector<HTMLElement>('[tabindex="-1"], button, input, select, textarea');
      focusable?.focus({ preventScroll: true });
    }
    setFocusTarget(null);
  }, [focusTarget]);

  const patch = (p: Partial<Project>) => {
    setProject((cur) => (cur ? { ...cur, ...p } : cur));
    setDirty(true);
  };

  const discardOk = () =>
    !dirty || window.confirm(`Leave ${project?.title.trim() || 'this project'} without saving? Unsaved answers will be lost.`);

  const start = (p: Project, at: StepId = 'in') => {
    setProject(p);
    setStep(at);
    setOpen(new Set(p.outcomes.slice(0, 1).map((o) => o.id)));
    setSettingsOpen(false);
    setDirty(false);
    setFileProblems([]);
    setFocusTarget({ id: 'step-heading', scroll: false });
    window.scrollTo(0, 0);
  };

  const go = (target: Target) => {
    setStep(target.step);
    if (target.outcomeId) {
      const id = target.outcomeId;
      setOpen((cur) => new Set(cur).add(target.step === 'anyway' ? anywayKey(id) : id));
      setFocusTarget({ id: `outcome-${id}`, scroll: true });
    } else setFocusTarget({ id: 'step-heading', scroll: true });
  };

  const toggle = (id: string, force?: boolean) =>
    setOpen((cur) => {
      const next = new Set(cur);
      if (force ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });

  const openFile = async (file: File) => {
    try {
      const { project: p, problems: found } = parseProject(JSON.parse(await file.text()));
      if (p) start(p);
      else setFileProblems(found);
    } catch {
      setFileProblems([{ path: file.name, message: 'is not a readable project file' }]);
    }
  };

  const save = () => {
    if (!project) return;
    download(`${slug(project.title)}.sroi.json`, `${JSON.stringify(project, null, 2)}\n`, 'application/json');
    setDirty(false);
  };

  const index = STEPS.findIndex((s) => s.id === step);
  const current = STEPS[index]!;
  const prev = STEPS[index - 1];
  const next = STEPS[index + 1];

  return (
    <div className="page">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="masthead">
        <div className="brand">
          <p className="wordmark">{PRODUCT_NAME}</p>
          <p className="tagline">{TAGLINE}</p>
        </div>
        <nav className="project-actions" aria-label="Project">
          <button type="button" className="text-button" onClick={() => discardOk() && start(exampleProject())}>
            Example
          </button>
          <button type="button" className="text-button" onClick={() => discardOk() && start(blankProject())}>
            New
          </button>
          <button type="button" className="text-button" onClick={() => discardOk() && fileInput.current?.click()}>
            Open
          </button>
          {project && (
            <>
              <button
                type="button"
                className="text-button"
                aria-expanded={settingsOpen}
                aria-controls="settings"
                onClick={() => setSettingsOpen((o) => !o)}
              >
                <Icon name="settings" />
                Settings
              </button>
              <button type="button" className="button button-primary button-sm" onClick={save}>
                <Icon name="download" />
                Save
              </button>
            </>
          )}
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void openFile(f);
              e.target.value = '';
            }}
          />
        </nav>
      </header>

      {fileProblems.length > 0 && (
        <div className="pen-box" role="alert">
          <p className="pen-title">
            <Icon name="alert" /> That file could not be opened
          </p>
          <ul>
            {fileProblems.map((p) => (
              <li key={`${p.path}${p.message}`}>
                <code>{p.path}</code> {p.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!project || !analysis || !waterfall || !states ? (
        <Intro
          onExample={(at) => start(exampleProject(), at)}
          onNew={() => start(blankProject())}
          onOpen={() => fileInput.current?.click()}
        />
      ) : (
        <main id="main" className="project">
          <div className="project-head">
            <h1>{project.title.trim() || 'Untitled program'}</h1>
            <p className="project-meta">
              {[project.organization, project.type === 'forecast' ? 'Forecast' : 'Looking back', `${project.priceYear} dollars`]
                .filter(Boolean)
                .join(' · ')}
              {dirty && <span className="unsaved"> · Not saved</span>}
            </p>
          </div>

          {settingsOpen && (
            <div id="settings">
              <Settings project={project} onChange={patch} onClose={() => setSettingsOpen(false)} />
            </div>
          )}

          <Strip
            project={project}
            analysis={analysis}
            waterfall={waterfall}
            active={step}
            states={states}
            onSelect={(s) => go({ step: s })}
            label="Steps of the logic model"
            id="strip"
          />

          <section className="step" aria-labelledby="step-heading">
            <div className="step-head">
              <h2 id="step-heading" tabIndex={-1}>
                <span className="step-n">{current.n}</span>
                {current.title}
              </h2>
              {step !== 'result' && analysis.central.ratio !== null && (
                <p className="live">
                  Ratio now <span className="figure">{ratio(analysis.central.ratio)}</span>
                </p>
              )}
            </div>
            {step === 'in' && <StepIn project={project} onChange={patch} />}
            {step === 'who' && <StepWho project={project} onChange={patch} />}
            {step === 'what' && <StepWhat project={project} waterfall={waterfall} open={open} onToggle={toggle} onChange={patch} />}
            {step === 'anyway' && <StepAnyway project={project} waterfall={waterfall} open={open} onToggle={toggle} onChange={patch} />}
            {step === 'result' && (
              <StepResult
                project={project}
                analysis={analysis}
                waterfall={waterfall}
                problems={problems}
                onGo={go}
                onSave={save}
                onCsv={() => download(`${slug(project.title)}-impact-map.csv`, impactMapCsv(project, analysis.central), 'text/csv')}
                onSettings={() => {
                  setSettingsOpen(true);
                  setFocusTarget({ id: 'settings', scroll: true });
                }}
              />
            )}

            <nav className="step-nav" aria-label="Previous and next step">
              {prev ? (
                <button type="button" className="button" onClick={() => go({ step: prev.id })}>
                  <Icon name="back" />
                  {prev.title}
                </button>
              ) : (
                <span />
              )}
              {next && (
                <button type="button" className="button button-primary" onClick={() => go({ step: next.id })}>
                  Next: {next.title}
                  <Icon name="arrow" />
                </button>
              )}
            </nav>
          </section>
        </main>
      )}

      <footer className="footer">
        <p>Runs entirely in your browser. Nothing you enter is uploaded or stored; save a project file to keep your work.</p>
        <p>
          Prices: Statistics Canada, Consumer Price Index, Table 18-10-0005-01, Statistics Canada Open Licence. Discount rates: Treasury Board
          of Canada Secretariat, Cost-Benefit Analysis Guide. Open source under the MIT licence.
        </p>
      </footer>
    </div>
  );
}
