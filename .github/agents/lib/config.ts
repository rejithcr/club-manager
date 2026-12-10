import fs from 'node:fs';
import path from 'node:path';

export interface PipelineConfig {
  paths: { frontend: string; backend: string; previewOutput: string };
  branches: { main: string; preview: string; previewPages: string };
  commands: { install: string; lint: string; test: string; build: string };
  limits: { maxReviewRounds: number; maxFixIterations: number; maxChangedFiles: number; maxDiffLines: number; maxInputTokens: number };
  deploy: { frontendPreviewUrlVariable: string; samFunctionUrlOutput: string };
}

export function repoRoot(): string {
  return process.env.REPO_ROOT ? path.resolve(process.env.REPO_ROOT) : process.cwd();
}

export function loadConfig(): PipelineConfig {
  const file = path.join(repoRoot(), 'pipeline.config.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')) as PipelineConfig;
}
