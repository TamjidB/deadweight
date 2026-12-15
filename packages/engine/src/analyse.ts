import { calculate, calculateScenario, scenarioPicker } from './calculate';
import { runChecks } from './checks';
import { breakeven, sensitivity } from './sensitivity';
import type { Analysis, CalcContext, Project } from './types';

/** The Treasury Board's central real discount rate for cost-benefit analysis. */
export const TBS_CENTRAL_RATE = 0.07;

/** Everything the results view needs: three scenarios, the reference-rate result, sensitivity, breakeven and checks. */
export function analyse(project: Project, ctx: CalcContext, referenceRate: number = TBS_CENTRAL_RATE): Analysis {
  const central = calculateScenario(project, ctx, 'central');
  const conservative = calculateScenario(project, ctx, 'conservative');
  const optimistic = calculateScenario(project, ctx, 'optimistic');
  const centralPick = scenarioPicker('central');
  const atReferenceRate = calculate(
    project,
    ctx,
    (ref, r) => (ref.kind === 'discountRate' ? referenceRate : centralPick(ref, r)),
    'custom',
  );
  return {
    central,
    conservative,
    optimistic,
    atReferenceRate,
    referenceRate,
    sensitivity: sensitivity(project, ctx),
    breakeven: breakeven(project, ctx),
    checks: runChecks(project, ctx, central, conservative),
    notValued: project.outcomes.filter((o) => !o.proxy).map((o) => o.id),
  };
}
