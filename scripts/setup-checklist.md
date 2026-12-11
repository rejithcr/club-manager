# AI Pipeline Setup Checklist

1. Create `preview` and `main` branches, and create `dev-preview` as a deploy output branch.
2. Run `npm ci && npm run pipeline:labels`.
3. Configure required Pages source:
   - production: GitHub Actions
   - preview: branch `dev-preview`, folder `/` after the first preview deployment
4. Create two GitHub identities: Developer identity and a distinct Reviewer identity. Store fine-grained tokens in `AGENT_GH_TOKEN` and `REVIEWER_GH_TOKEN`.
5. Add Gemini and/or Claude secrets.
6. Create the AWS OIDC role with `infra/github-oidc-trust.json`, then attach `infra/github-actions-deploy-policy.json` as its permissions policy. The trust policy alone does not grant S3 access.
7. Add AWS role secrets and Lambda environment secrets.
8. Configure repository variables from `docs/AI_PIPELINE.md`.
9. Protect `preview` and `main`; allow the Developer token and merge identity where required.
