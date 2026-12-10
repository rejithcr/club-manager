import { execFileSync } from 'node:child_process';
import path from 'node:path';

export function git(args: string[], cwd = process.cwd(), dryRun = process.env.DRY_RUN === 'true'): string {
  if (dryRun && /^(push|commit|checkout|switch|merge|revert)/.test(args[0])) {
    console.log(JSON.stringify({ event: 'dry_run_git', args }));
    return '';
  }
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60) || 'issue';
}
