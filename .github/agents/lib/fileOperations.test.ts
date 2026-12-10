import { describe,it,expect } from 'vitest';
import path from 'node:path';
import os from 'node:os';
import { validateFileOperations } from './fileOperations';

describe('validateFileOperations', () => {
  it('allows normal source changes', () => {
    expect(() => validateFileOperations([{action:'update',path:'src/a.ts',content:'ok'}], '/repo')).not.toThrow();
  });
  it('rejects traversal and protected paths', () => {
    expect(() => validateFileOperations([{action:'update',path:'../secrets.txt',content:'x'}], os.tmpdir())).toThrow();
    expect(() => validateFileOperations([{action:'update',path:'\\.github/workflows/a.yml',content:'x'}], os.tmpdir())).toThrow();
  });
});
