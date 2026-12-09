# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

This repo is the planned rebuild of `www.esotericon.net`, the site for an annual conference on esoteric topics. The current site runs on Wix. The new one will be a static Astro site served from S3 through CloudFront.

The work is tracked as GitHub issues #1–#13. Each workspace is a basic skeleton until its issue fills it in. The agreed plan:

- `SPEC.md` is the source of truth for scope, pages, content model, design tokens, infrastructure, CI and cutover. It also has the open-items list.
- `docs/adr/` holds the decisions that were real trade-offs. Read the relevant ADR before changing anything it covers. If you reverse a decision, add a new ADR rather than silently diverging. ADRs use the short format: a title plus 1–3 sentences, with optional sections only when they add value.

If code and `SPEC.md` disagree, raise it with the user rather than picking one.

## Planned architecture (see SPEC.md §3, §7, §8)

The repo is an npm-workspaces monorepo with one lockfile and three workspaces:

- **`site/`** is the Astro site. Content lives in collections (`conferences`, `speakers`, `schedule`), all keyed by conference year.
  - `currentConference` in the site config switches between holding mode (`null`) and conference mode (a year).
  - A year's `tickets.open` flag decides whether `/tickets/` is built at all.
- **`infra/`** is a single CDK stack in TypeScript, in `us-east-1`. It contains:
  - a private S3 bucket behind CloudFront (OAC)
  - a CloudFront Function for the apex-to-`www` redirect, clean URLs and the old Wix redirects
  - Route 53
  - SES
  - the contact Lambda
  - the GitHub OIDC deploy role
  - budget and alarm notifications

  Redirects belong in the CloudFront Function. Route 53 can't send redirects, and S3 website hosting is deliberately not used (ADR 0005).

- **`functions/contact/`** is the contact-form Lambda.
  - Requests come in as `POST /api/contact`, routed by CloudFront to a Function URL. The Lambda rejects any request missing CloudFront's secret origin header.
  - It checks a honeypot, then verifies the Turnstile token server-side.
  - It sends through SES: From `contact@esotericon.net`, Reply-To the visitor. The visitor's address never goes in From.

**The mailing list is Buttondown**, through a plain HTML embed form. It is not built on AWS (ADR 0004).

**Constraints that shape the code:**

- **Public repo.** Nothing secret goes in code. The Turnstile secret lives in SSM, AWS access is through OIDC, and personal email addresses live in SSM Parameter Store (for example `/esotericon/alert-email`) and are read at deploy time, so they never appear in the repo or in the public Actions logs.
- **Dark-only design.** Use the colour tokens and the Marcellus/Alegreya type set in SPEC.md §4. Fonts are self-hosted. Use the frontend-design skill for UI work.
- **Modern web platform.** Before writing or changing HTML, CSS or browser JavaScript in `site/`, use the modern-web-guidance skill: `npx -y modern-web-guidance@latest search "<2–5 word task>"`, then `retrieve "<id>"`, and follow the guide. Skip it for infra, CI and tooling. For a broad audit, run `npx -y modern-web-guidance@latest legacy-scan site/src`. It was last clean on 2026-12-09.
- **JavaScript.** Pages must work without it, apart from Turnstile on Contact. No analytics scripts.
- **Quality bar.** WCAG 2.2 AA, responsive down to 360px, Lighthouse ≥ 95.

## Commands

Node 24 (`.nvmrc`). Run these from the repo root. Workspace names are `@esotericon/site`, `@esotericon/infra` and `@esotericon/contact`.

```sh
npm ci                     # install (one lockfile for all workspaces)
npm run lint               # ESLint + Stylelint + markdownlint + Prettier check
npm run format             # Prettier --write
npm run typecheck          # astro check + tsc in infra and functions/contact
npm run build              # build the site into site/dist
npm test                   # every workspace's tests (site needs a fresh build first)
npm run dev -w @esotericon/site            # local preview at http://localhost:4321
npm run synth -w @esotericon/infra         # cdk synth
npm run brand -w @esotericon/site          # re-render favicons + share image into site/public (commit the output)
npm run build:fixture -w @esotericon/site  # build the sample conference into site/dist-fixture (npm test does this)
npm run demo -w @esotericon/site           # preview the demo site locally (2028 current, 2026 past)
AWS_PROFILE=esotericon npm run demo:deploy # publish the demo to its own CloudFront address
AWS_PROFILE=esotericon npm run demo:destroy  # delete the demo stack and everything in it
```

**Single tests:**

- Lambda or infra (Vitest): `npm test -w @esotericon/contact -- -t "rejects methods"`, or pass a file path.
- Update the CDK snapshot after an intended infrastructure change: `npm test -w @esotericon/infra -- -u`.
- Site (Playwright): from `site/`, run `npx playwright test -g "/about/"`. First run `npx playwright install chromium` once. The site tests run against `site/dist`, so build before testing.
- Link check only: `npm run check:links -w @esotericon/site`.
- **Demo conferences** (`site/demo/`, 2026 and 2028) are invented content for showing colleagues. They're built as one site with `ESOTERICON_DEMO=2028` (2028 current, 2026 under Past conferences) into `site/dist-demo-2028`, carry a demo banner and `noindex`, and deploy to a separate `EsotericonDemo` stack. That stack exists only with `-c demo=true`, so CI never touches it. Delete the demos before launch (#13).
- Conference mode is tested against a sample conference (year 2099) in `site/tests/fixtures/content/`. It's built to `site/dist-fixture` and served on port 4322; the real build is served on 4321. Shared checks (axe, layout, metadata) run on every page of both. Preview it with `ESOTERICON_FIXTURE=1 npx astro preview` from `site/`.
- CloudFront Function (`infra/edge/viewer-request.cjs`): CloudFront runs a restricted JavaScript (no `for...of`, for example), which Node unit tests can't catch. Before merging any change to it, run `AWS_PROFILE=esotericon npm run test:edge -w @esotericon/infra`, which runs it in the real runtime. A function that won't run makes CloudFront return 503 on every request.

**How the site checks work:**

- The axe test discovers every page in `site/dist`, so new pages get an accessibility check automatically.
- The link check ignores external URLs.
- `astro preview` is started with `--ignore-lock`, because Astro 7 refuses to start a second preview server otherwise.

**Pinned versions:**

- TypeScript stays below 6.1, because typescript-eslint and `@astrojs/check` don't support newer releases yet.
- ESLint 10 needs `eslint-plugin-jsx-a11y-x`, not `eslint-plugin-jsx-a11y`.
- Dependabot is set up to respect both.

**CI:** `.github/workflows/ci.yml` runs lint, typecheck, build, test and synth on every pull request and on `main`. `deploy.yml` (#2) deploys from `main` only, after CI passes. There is no staging environment.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `Homan13/esotericon.net`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
