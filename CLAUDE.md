# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

This repo is the planned rebuild of www.esotericon.net, the site for an annual conference on esoteric topics. The current site runs on Wix. The new one will be a static Astro site served from S3 through CloudFront.

**No code exists yet.** The repo contains only the agreed plan:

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

- **Public repo.** Nothing secret goes in code. The Turnstile secret lives in SSM, AWS access is through OIDC, and personal email addresses are passed in as CDK context or parameters.
- **Dark-only design.** Use the colour tokens and the Marcellus/Alegreya type set in SPEC.md §4. Fonts are self-hosted. Use the frontend-design skill for UI work.
- **JavaScript.** Pages must work without it, apart from Turnstile on Contact. No analytics scripts.
- **Quality bar.** WCAG 2.2 AA, responsive down to 360px, Lighthouse ≥ 95.

## Commands

None exist yet. Once the workspaces are scaffolded, record the real build, lint, test and single-test commands here. The planned CI (`.github/workflows/ci.yml`) runs:

- ESLint, Prettier, Stylelint and markdownlint
- `astro check` and `astro build`
- link check and axe accessibility checks
- CDK synth and snapshot tests
- Lambda unit tests
- the SonarQube Cloud quality gate

`deploy.yml` deploys from `main` only, after CI passes. There is no staging environment. Preview locally with `astro dev`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `Homan13/esotericon.net`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
