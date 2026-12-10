import { Octokit } from '@octokit/rest';

export function octokit(token = process.env.AGENT_GH_TOKEN ?? process.env.GITHUB_TOKEN): Octokit {
  if (!token) throw new Error('AGENT_GH_TOKEN or GITHUB_TOKEN is required');
  return new Octokit({ auth: token });
}

export function repo(): { owner: string; repo: string } {
  const full = process.env.GITHUB_REPOSITORY;
  if (!full) throw new Error('GITHUB_REPOSITORY is required');
  const [owner, repo] = full.split('/');
  return { owner, repo };
}
