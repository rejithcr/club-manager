import { describe,it,expect } from 'vitest';
import { parseIssueNumbers } from './issueParser';

it('parses Closes and Refs trailers', () => {
  expect(parseIssueNumbers('Closes #12\nRefs #4')).toEqual([12,4]);
});
