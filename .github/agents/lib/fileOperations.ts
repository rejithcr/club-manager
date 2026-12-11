import fs from 'node:fs';
import path from 'node:path';

export interface FileOperation { action: 'create' | 'update' | 'delete'; path: string; content?: string; patch?: string }

export function validateFileOperations(operations: FileOperation[], root: string): void {
  for (const op of operations) {
    const normalized = op.path.replace(/\\/g, '/');
    if (normalized.startsWith('/') || normalized.includes('..')) throw new Error(`Unsafe path: ${normalized}`);
    if (normalized.startsWith('.github/workflows/') || normalized.startsWith('.github/agents/')) throw new Error(`Protected path: ${normalized}`);
    if (/(^|\/)(\.env|.*\.pem|.*\.key|secrets\/)/i.test(normalized)) throw new Error(`Secret path denied: ${normalized}`);
    if (/(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/.test(normalized)) throw new Error(`Lockfile change denied: ${normalized}`);
    const absolute = path.resolve(root, normalized);
    if (!absolute.startsWith(path.resolve(root) + path.sep)) throw new Error(`Path escapes repository: ${normalized}`);
  }
}

export function applyFileOperations(operations: FileOperation[], root: string): void {
  validateFileOperations(operations, root);
  for (const op of operations) {
    const file = path.join(root, op.path);
    if (op.action === 'delete') {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } else {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      if (op.action === 'update' && op.patch) throw new Error('Patch operations are not supported by this validator; supply full content');
      if (typeof op.content !== 'string') throw new Error(`Missing content for ${op.path}`);
      fs.writeFileSync(file, op.content, 'utf8');
    }
  }
}
