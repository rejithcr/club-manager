# Automated AI Implementation Pipeline

This repository turns labeled GitHub issues into reviewed pull requests, preview deployments, an approval decision, and production deployments.

## Architecture

```mermaid
flowchart LR
  I[Issue with ai-feature] --> A[Architect agent]
  A -->|design-ready| D[Developer agent]
  D --> P[PR feature/issue-N]
  P --> R[Reviewer agent]
  R -->|changes| D
  R -->|approve and squash| V[preview]
  V --> FP[Expo export to dev-preview]
  V --> BP[SAM Lambda preview]
  FP --> PV[Preview URL]
  BP --> PV
  PV --> H{Human decision}
  H -->|user-approved| U[Remain on preview]
  H -->|user-rejected| X[Revert commit]
  U -->|preview merged to main| Prod[Production Pages + Lambda]
```

## State machine

```mermaid
stateDiagram-v2
  [*] --> ai_feature: issue labeled ai-feature
  ai_feature --> needs_clarification
  ai_feature --> needs_human
  ai_feature --> design_ready
  needs_clarification --> design_ready: clarification reply
  design_ready --> in_development
  in_development --> pr_open
  pr_open --> changes_requested
  changes_requested --> pr_open: Developer rerun
  pr_open --> merged_to_preview
  merged_to_preview --> deployed_in_preview
  deployed_in_preview --> deployed_in_preview
  deployed_in_preview --> reverted: user-rejected
  reverted --> deployed_in_preview: redeploy
  deployed_in_preview --> deployed_in_production: preview merged to main
  any --> needs_human: unrecoverable failure or review limit
```

The stage labels are mutually exclusive. `user-approved` and `user-rejected` are decisions and may coexist temporarily with a stage label until the pipeline normalizes it.

## Repository assumptions

- Frontend source is `/src`; static export output is `/dist`.
- Backend source is `/backend`.
- Main branch: `main`; integration branch: `preview`; Pages preview output: `dev-preview`.
- The existing Expo app reads `EXPO_PUBLIC_API_URL`, with the current Lambda URL as a compatibility fallback.
- GitHub Pages has one site, so preview uses a dedicated `dev-preview` branch and production uses the Pages deployment action from `main`.

All paths, commands, limits, and branches are configurable in `pipeline.config.json`.

## One-time setup

### GitHub

1. Bootstrap labels:

   ```powershell
   npm ci
   npm run pipeline:labels
   ```

2. Create `preview` and `main`. Preserve `preview` as the PR base.
3. Create GitHub environments `preview` and `production`. Optionally add required reviewers to `production`.
4. Configure Pages:
   - Preview: deploy from `dev-preview`, `/`, after the first preview workflow.
   - Production: Source = GitHub Actions.
5. Create a GitHub App or fine-grained PAT. Grant Contents, Issues, Pull requests, Actions (read), and Pages as needed.
   - `AGENT_GH_TOKEN`: Developer and workflow mutations.
   - `REVIEWER_GH_TOKEN`: a different identity used to approve and merge.
   - Default `GITHUB_TOKEN` events do not trigger downstream workflows. Agent mutations must use the installation token/PAT.

### Branch protection

Protect `preview` and `main`:

- Require the `CI` status check.
- Require pull request review before merging where policy requires.
- Allow squash merges only.
- Allow the Developer bot to push feature branches and the Reviewer bot to merge.
- Do not grant workflow tokens bypass rights unless intentionally configured.

### Secrets

- `GEMINI_API_KEY`
- `ANTHROPIC_API_KEY` (only when Claude is used)
- `AGENT_GH_TOKEN`
- `REVIEWER_GH_TOKEN`
- `AWS_ROLE_ARN_PREVIEW`
- `AWS_ROLE_ARN_PRODUCTION`
- `JWT_SECRET_KEY`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`

### Variables

`LLM_PROVIDER`, `LLM_FALLBACK_PROVIDER`, `ARCHITECT_MODEL`, `DEVELOPER_MODEL`, `REVIEWER_MODEL`, `MAX_REVIEW_ROUNDS`, `MAX_FIX_ITERATIONS`, `AWS_REGION`, `REVERT_MODE`, and `PREVIEW_FRONTEND_URL`.

## LLM switching

Set `LLM_PROVIDER=gemini` or `LLM_PROVIDER=claude` in GitHub repository variables. Set the matching key secret and optional role model variables. No workflow or code edits are required. Defaults come from `.github/agents/llm/models.json`.

The provider retry policy also supports `LLM_FALLBACK_PROVIDER`.

## AWS setup

1. Create a GitHub OIDC provider for `token.actions.githubusercontent.com`.
2. Replace placeholders in `infra/github-oidc-trust.json` and create separate preview/production IAM roles.
3. Attach `infra/github-actions-deploy-policy.json` as a permissions policy to the role assumed by GitHub Actions (currently `GITHUB_CONNECTION_ROLE`). The trust policy alone is not sufficient. Its S3 access is scoped to the `ccm-common-storage/club-manager-preview/` artifact prefix.
4. Store role ARNs as `AWS_ROLE_ARN_PREVIEW` and `AWS_ROLE_ARN_PRODUCTION`.
5. Deploy with the SAM workflow. `infra/template.yaml` creates preview and production function stacks, aliases, Function URLs, and HTTP APIs.

The trust file currently uses a placeholder repository subject and account ID; replace both before deployment.

## Resilience

LLM and HTTP operations use exponential backoff, jitter, `Retry-After`, request timeouts, and permanent-error classification. JSON is repaired once with validation feedback. Provider/request metadata is logged; API keys, prompts, and raw responses are not.

Dry-run mode:

```powershell
$env:DRY_RUN="true"
npm run agent:architect
npm run agent:developer
npm run agent:reviewer
```

Dry run is a local safety mode: it suppresses Git push/commit operations and should not be combined with live GitHub write tokens.

## Operations

- User approval: add `user-approved`.
- Rejection: add `user-rejected`. Direct revert is the default; set `REVERT_MODE=pr` for revert PR mode.
- Review limit: default 3 rounds.
- Fix limit: default 3 iterations.
- Cost is bounded by model token limits and file/diff limits in `pipeline.config.json`.

## Troubleshooting

- `missing API key`: set the secret matching `LLM_PROVIDER`.
- No downstream workflow: ensure mutations use `AGENT_GH_TOKEN` or an installation token.
- Reviewer cannot merge: grant `REVIEWER_GH_TOKEN` approval/merge rights and verify branch protection.
- Preview Pages not updated: verify `dev-preview` exists and is selected in Pages settings.
- Backend smoke failure: verify the stack `FunctionUrl` output and the `preview`/`production` environment credentials.
- Revert conflict: label is changed to `needs-human`; resolve manually and remove conflicting state labels.

## Test the whole flow

1. Run `npm run pipeline:labels`.
2. Open an issue with the `ai-feature` label and acceptance criteria.
3. Confirm Architect posts `<!-- ai-design:v1 -->` and `design-ready`.
4. Confirm Developer creates `feature/issue-N-*`, CI passes, and PR targets `preview`.
5. Confirm Reviewer approves or requests changes.
6. Merge or let it auto-squash merge, then verify preview frontend and Lambda.
7. Add `user-approved` or `user-rejected`.
8. Merge `preview` into `main` and verify production.
