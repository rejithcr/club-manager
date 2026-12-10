import { describe,it,expect } from 'vitest';
import { replaceStageLabel } from './labels';

it('keeps decision labels while replacing stage labels', () => {
  expect(replaceStageLabel(['ai-feature','design-ready','user-approved'],'pr-open')).toEqual(['ai-feature','user-approved','pr-open']);
});
