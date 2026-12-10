export type StageLabel = 'needs-clarification' | 'design-ready' | 'in-development' | 'pr-open' | 'changes-requested' | 'merged-to-preview' | 'deployed-in-preview' | 'reverted' | 'deployed-in-production' | 'needs-human';
export const STAGE_LABELS: StageLabel[] = ['needs-clarification','design-ready','in-development','pr-open','changes-requested','merged-to-preview','deployed-in-preview','reverted','deployed-in-production','needs-human'];

export function replaceStageLabel(labels: string[], next: StageLabel | null): string[] {
  const kept = labels.filter(label => !STAGE_LABELS.includes(label as StageLabel));
  return next ? [...kept, next] : kept;
}
