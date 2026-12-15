import { useMemo } from 'react';
import { adjustmentWaterfall, analyse } from '@deadweight/engine';
import { ctx, exampleProject, referenceRate } from '../data';
import type { StepId } from '../plain';
import { Icon } from './Icon';
import { Strip } from './Strip';

interface Props {
  onExample: (step?: StepId) => void;
  onNew: () => void;
  onOpen: () => void;
}

export function Intro({ onExample, onNew, onOpen }: Props) {
  const example = useMemo(() => {
    const project = exampleProject();
    return { project, analysis: analyse(project, ctx, referenceRate), waterfall: adjustmentWaterfall(project, ctx) };
  }, []);

  return (
    <main className="intro" id="main">
      <div className="intro-text">
        <h1>Work out what your program is worth, and show your working.</h1>
        <p className="intro-lede">
          Answer plain questions about who your program helps and what changes for them. Deadweight puts a dollar value on the change with
          cited Canadian figures, takes away what would have happened anyway, and gives you a ratio with its range and the assumptions it
          rests on.
        </p>
        <div className="actions">
          <button type="button" className="button button-primary" onClick={() => onExample()}>
            Try the example
            <Icon name="arrow" />
          </button>
          <button type="button" className="button" onClick={onNew}>
            Start your own
          </button>
          <button type="button" className="button button-quiet" onClick={onOpen}>
            <Icon name="open" />
            Open a saved project
          </button>
        </div>
      </div>

      <figure className="intro-model">
        <Strip
          project={example.project}
          analysis={example.analysis}
          waterfall={example.waterfall}
          onSelect={(s) => onExample(s)}
          label="The example program as a logic model"
        />
        <figcaption>
          The example: {example.project.title}, a fictional supportive housing program. Select a box to open the example there.
        </figcaption>
      </figure>

      <dl className="principles">
        <div>
          <dt>Zero is a claim.</dt>
          <dd>Saying none of the change would have happened anyway is a strong claim. Deadweight asks you to back it up.</dd>
        </div>
        <div>
          <dt>A range, not a number.</dt>
          <dd>Say how sure you are and the ratio comes with its range, what moves it most, and how wrong it could be before it drops below 1 : 1.</dd>
        </div>
        <div>
          <dt>Some things aren’t for sale.</dt>
          <dd>Feeling safe or belonging can be reported beside the ratio without forcing a dollar figure onto it.</dd>
        </div>
      </dl>
    </main>
  );
}
