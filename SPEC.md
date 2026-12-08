# Esotericon website — specification

Status: agreed 2026-12-08. Not yet built.

This rebuilds `www.esotericon.net`. The new site is a static Astro site served from S3 through CloudFront, replacing the current Wix site. Decisions that were real trade-offs are recorded in [`docs/adr/`](docs/adr/).

## 1. Purpose

- **Subject:** Esotericon is a single-day conference on esoteric, contemplative and philosophical traditions. It is open to all and not tied to any one lineage. It began in 2019 as a gathering of Masonic members, ran virtually in 2020–21, and is now open to everyone. The next conference is in 2028.
- **Audience:** seekers, scholars and members of initiatic orders (Masonic, Rosicrucian, Hermetic and others), and curious newcomers.
- **Primary job, by mode:**
  - **Holding mode** (now until 2028 is announced): make the event feel serious and worth waiting for, and collect email sign-ups.
  - **Conference mode** (once a year is announced): say what, when and where, who is speaking, and how to buy a ticket.
- **Content:** nothing from 2026 is carried over; this is a fresh start. The maintainer is a single technical person, Kevin, who also edits the copy.

## 2. Site structure

| Page              | URL                       | When it exists                                                                                                                                                                                        |
| ----------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home              | `/`                       | Always. Holding mode shows the figure, a "See you in 2028" message, email sign-up and social links. Conference mode shows the year's logo, theme, dates, venue, speakers and a ticket call-to-action. |
| About             | `/about/`                 | Always                                                                                                                                                                                                |
| Contact           | `/contact/`               | Always                                                                                                                                                                                                |
| Privacy           | `/privacy/`               | Always, linked in the footer                                                                                                                                                                          |
| Speakers          | `/speakers/`              | Conference mode, once speakers exist                                                                                                                                                                  |
| Schedule & travel | `/schedule/`              | Conference mode                                                                                                                                                                                       |
| Tickets           | `/tickets/`               | Only while `tickets.open` is true                                                                                                                                                                     |
| Waiver            | `/waiver/`                | Conference mode                                                                                                                                                                                       |
| Past conferences  | `/past/`, `/past/{year}/` | Whenever a conference year other than the current one exists (#28). A year's page keeps its theme, introduction, speakers and programme; hotels, travel, the waiver and tickets are left out.         |

**At launch:** Home (holding mode), About, Contact and Privacy.

**Footer:**

- Facebook (facebook.com/esotericon)
- Twitter/X (twitter.com/MAEsotericon)
- TikTok (handle to be confirmed)
- Privacy link
- Copyright year, generated at build time

**Redirects** (see §7):

- `/schedule-1` → `/`
- `/speakers` → `/` until the page exists
- `/disclaimer` → `/`
- `/tickets` → `/` while tickets are closed

## 3. Content model (Astro content collections)

Each year is one folder, `site/src/content/conferences/<year>/`. The schemas live in `site/src/content/schemas.ts`, and the build fails on a missing or wrong field.

```text
conferences/2028/
├── conference.md      year, theme, tagline, dates, venue, logo (+ logoAlt), travel, addOns
│                      (+ tickets in #11); the body is the year's introduction
├── waiver.md          title, updated; the body is the waiver text
├── schedule.yaml      days → slots: start, end?, title, speaker? (file name), room?, kind
└── speakers/*.md      name, photo?, talkTitle, talkAbstract?, links, order; the body is the bio
```

- **Belonging to a year:** speakers and schedule slots belong to a year by their folder, not by a `conference` field.
- **Speaker references:** a slot's `speaker` is the speaker's file name, and the build fails if that file doesn't exist.
- **Logo:** without a yearly `logo`, the home page shows the squared circle.
- **Test data:** the sample conference used by the tests lives in `site/tests/fixtures/` and is built only into `site/dist-fixture` (`ESOTERICON_FIXTURE=1`), never into the deployed `dist`.

- **Site config** (`site/src/config.ts` or a data file):
  - `currentConference: year | null`. `null` means holding mode.
  - `social` links
  - `buttondown` username
  - `turnstileSiteKey`

**How the two switches work:**

- **Switching modes** means editing one value, `currentConference`.
- **Opening ticket sales** means setting `tickets.open: true` and `paypalUrl` on that year's entry. That builds the Tickets page and shows it in the menu and on Home. Setting it back to `false` removes the page, and the URL redirects home.
- **When a conference ends**, its entry is left as it is. It later becomes that year's archive page.

## 4. Design

The design direction is the **"Tracing board"** (ADR [0006](docs/adr/0006-dark-only-tracing-board-identity.md)). Build it with the frontend-design skill.

### Figure (hero)

- The figure is a "squared circle": a square inside a circle inside a triangle.
- The seven classical planetary signs are spaced around the outer ring: ☉ ☽ ☿ ♀ ♂ ♃ ♄.
- It is drawn as inline SVG in gilt and verdigris strokes.
- **Animation:** a single draw-on sequence on page load, lasting about 2.5 seconds. With `prefers-reduced-motion` it is shown fully drawn. Nothing else moves on its own.
- **Layout:** pages are laid out like a diagram, with content placed around the figure rather than stacked in cards.

### Brand marks

- **Permanent Esotericon mark:** a wordmark plus a small symbol taken from the figure, designed as SVG. It is used for the site header, favicon and Open Graph / social share images every year.
- **Yearly conference logo:** supplied by Kevin and stored on that year's `conferences` entry. It is shown only in conference mode, as the centrepiece of the home page. The permanent mark stays in the header.

### Colour tokens (dark only, no light mode)

| Token           | Hex       | Use                                                             |
| --------------- | --------- | --------------------------------------------------------------- |
| `--lapis-night` | `#0F1A33` | Page ground                                                     |
| `--lapis`       | `#1C2E57` | Raised surfaces                                                 |
| `--gilt`        | `#C8A24A` | Figure lines, links, the mark                                   |
| `--verdigris`   | `#5E9484` | Secondary lines, focus outlines                                 |
| `--bone`        | `#E9E1CC` | Text                                                            |
| `--oxblood`     | `#7A2630` | The single primary action, such as "Buy ticket". Use sparingly. |

All text and colour pairs must meet WCAG 2.2 AA contrast.

### Typography

- **Headings: Marcellus.** Flared, inscriptional capitals.
- **Body: Alegreya.** A calligraphy-influenced old-style serif, with italics and small caps for speaker names and talk titles.
- **Hosting:** both fonts are self-hosted, with no requests to Google Fonts.
- **Type scale and measure:** follow _The Elements of Typographic Style_.
  - Body line length is at most about 75 characters.
  - Serif body text gets generous line-height.

### Avoid

- The template tells listed in the frontend-design skill:
  - all-caps eyebrow labels
  - middle-dot meta strings
  - `→` appended to links
  - card grids with uniform radius and shadow
- Cinzel and other stock "mystical" fonts.
- Imagery that favours one tradition.

### Copy

- Claude drafts and Kevin edits.
- **Voice:** plain, lightly ceremonial, and not tied to any tradition.
- **Wording:** sentence case, active verbs, and CTAs that say what happens ("Join the list", "Send message", "Buy ticket").

## 5. Forms

### Contact form (ADR [0003](docs/adr/0003-contact-form-lambda-ses.md))

- **Fields:** Name, Email, Subject, Message, a hidden honeypot field, and the Cloudflare Turnstile widget.
- **Flow:** the form POSTs to `/api/contact`, which CloudFront routes to a Lambda Function URL. The cache behaviour for `/api/*` disables caching, allows POST, and forwards all viewer headers except Host. Because the request is same-origin, no CORS is needed.
- **Lambda** (TypeScript, Node LTS):
  1. Validates the fields.
  2. Rejects the request if the honeypot is filled or the time to submit is implausibly short.
  3. Verifies the Turnstile token server-side through `siteverify`.
  4. Sends through SES. From is `contact@esotericon.net`, To is the organiser's Gmail, and Reply-To is the visitor's address. The visitor's address never goes in From.
- **Secrets:** the Turnstile secret is kept in SSM Parameter Store as a SecureString.
- **Limits and access:**
  - Reserved concurrency of about 2–5.
  - The Function URL checks a secret origin header added by CloudFront, so direct calls are rejected.
- **SES:**
  - Domain identity with Easy DKIM, a custom MAIL FROM (`bounce.esotericon.net`), SPF, and DMARC starting at `p=none`. All of these records live in Route 53.
  - SES stays in **sandbox** with the destination Gmail verified, which is enough because the form only ever sends to that one address.
- **Without JavaScript:** the form still renders. The page explains that the spam check needs JavaScript, and shows the email address as a fallback.
- **Fallback provider:** Forminit's free tier (formerly Getform), documented but not built.

### Mailing list (ADR [0004](docs/adr/0004-mailing-list-buttondown.md))

- **Provider:** Buttondown, free tier (up to 100 subscribers).
- **Form:** Buttondown's plain HTML embed form (`action=…/embed-subscribe`), submitted normally rather than with `fetch`.
- **Double opt-in:** always on.
- **Sending domain:** set up in Buttondown with DNS records in Route 53.
- **If the list is expected to pass about 100:** re-evaluate EmailOctopus (free up to 2,500).
- **Before the first announcement is sent:** add a physical postal address to the email footer, as CAN-SPAM requires (see Open items).

### Privacy page

- **What is collected:** contact messages and email sign-ups.
- **Where it is stored:** AWS (SES and Lambda logs) and Buttondown.
- **Removal:** how to unsubscribe or ask for deletion.
- **Tracking:** there are no cookies and no tracking scripts. Turnstile is the one third-party script, used on the Contact page only.

## 6. Quality bar

- **Accessibility:** WCAG 2.2 AA, with visible keyboard focus.
- **Mobile:** responsive down to 360px wide.
- **JavaScript:** the site works fully without it, except Turnstile on the Contact page.
- **Lighthouse:** at least 95 in every category.
- **Analytics:** CloudFront's built-in reports only. No analytics script.

## 7. Infrastructure (ADR [0002](docs/adr/0002-aws-cdk-typescript.md))

- **CDK app:** one TypeScript CDK app with one stack in **`us-east-1`**. CloudFront certificates must live there.
- **S3:** a private bucket, with no public access and no website endpoint. CloudFront reaches it through Origin Access Control (OAC).
- **CloudFront:**
  - Standard pay-as-you-go pricing. The flat-rate free plan can be revisited later.
  - Aliases are `www.esotericon.net` (canonical) and `esotericon.net`.
  - The certificate comes from ACM and covers both names.
  - Behaviours: the default behaviour serves the S3 origin. `/api/*` goes to the Lambda Function URL origin.
- **CloudFront Function** (viewer request), per ADR [0005](docs/adr/0005-redirects-in-cloudfront-function.md):
  - 301 from `esotericon.net` to `www.esotericon.net`
  - clean URLs (`/about` → `/about/index.html`)
  - legacy Wix redirects, plus `/tickets` while sales are closed
- **Route 53:** a public hosted zone with A/AAAA alias records for the apex and `www`, and the SES and Buttondown DNS records.
- **Contact Lambda:** the Function URL, SES identity and configuration set, and the SSM parameter reference.
- **GitHub deploy role:** an OIDC provider and role that the deploy workflow can assume. It is limited to this repo's `main` branch, and has no long-lived keys.
- **Alerts:** sent by email to the organiser's Gmail through SNS.
  - AWS Budgets alert at $5/month
  - CloudWatch alarm on Lambda errors
  - alarm on SES bounces or complaints
- **Site deploy:** sync `site/dist` to S3, then invalidate CloudFront.
- **Environments:** production only (ADR [0008](docs/adr/0008-production-only.md)). Previews run locally with `astro dev`.

## 8. Repository and CI

- **Repo:** public on GitHub (ADR [0009](docs/adr/0009-public-repo-sonarqube-cloud.md)). One npm-workspaces monorepo with a single lockfile.

```text
/
├── .github/
│   ├── workflows/ci.yml        # PRs and pushes: lint, build, test, Sonar
│   ├── workflows/deploy.yml    # main, after CI passes: cdk deploy, s3 sync, invalidate
│   └── dependabot.yml
├── site/                       # Astro site
│   ├── src/content/            # conferences, speakers, schedule
│   └── tests/                  # link check, axe accessibility
├── infra/                      # CDK app
│   └── test/                   # synth and snapshot tests
├── functions/contact/          # contact Lambda
│   └── test/                   # unit tests
├── docs/adr/
├── eslint.config.js  .prettierrc  .stylelintrc  .markdownlint.jsonc
├── sonar-project.properties
├── package.json                # workspaces; root `npm test` runs every workspace
└── SPEC.md
```

**`ci.yml` runs:**

- ESLint (with the Astro and TypeScript plugins), Prettier check, Stylelint and markdownlint
- `astro check` and `astro build`
- internal link check
- axe accessibility checks on the built pages
- CDK synth and snapshot test
- Lambda unit tests: Turnstile checking, honeypot, and the shape of the SES email
- SonarQube Cloud analysis, whose quality gate must pass before a pull request can merge

**`deploy.yml`** runs only on `main` after CI passes. It assumes the OIDC role, then runs `cdk deploy`, `aws s3 sync --delete` and a CloudFront invalidation.

**Secrets:** nothing secret is committed. The Turnstile secret is in SSM. GitHub holds only the AWS role ARN and the Sonar token.

## 9. Cutover from Wix

The domain is registered at Wix (paid until 2029-08-03) with Wix DNS. There are no MX records, and the contact address is Gmail.

1. Deploy, then test the site on the default `*.cloudfront.net` address.
2. Create the Route 53 zone with all records, including SES and Buttondown.
3. Lower TTLs, then switch the nameservers in the Wix registrar account to Route 53.
4. Check HTTPS, the redirects, the contact form and the sign-up form on the real domain.
5. Cancel the Wix premium plan. The registration stays at Wix unless it is moved later.

**Timing:** no hard deadline, but launch well before the 2028 announcement.

## 10. Manual steps for the maintainer

- Create a Cloudflare account and a Turnstile widget for `www.esotericon.net`, then store the secret in SSM.
- Create a Buttondown account and set up its sending domain.
- Create the SonarQube Cloud project and add the token to GitHub.
- Verify the destination Gmail address in SES.
- Bootstrap CDK in the AWS account (`cdk bootstrap aws://ACCOUNT/us-east-1`).
- Change the nameservers at Wix during cutover.

## 11. Open items

- [ ] **Postal address for the newsletter footer** (CAN-SPAM). The organisation is moving location in 2028. Needed before the first announcement is sent, not before launch.
- [ ] **TikTok handle** for the footer.
- [ ] **Twitter/X:** confirm `twitter.com/MAEsotericon` is still the account to link.
- [ ] **2028 details** (dates, venue, theme, logo, speakers). Adding them switches the site to conference mode.
- [ ] **About page copy:** Claude drafts, Kevin edits.
- [ ] **CloudFront flat-rate free plan:** check whether it supports the Lambda origin and CDK, then decide whether to move to it.
- [ ] **Past conferences:** the archive is built (#28). Decide whether to back-fill 2019–2026 with real content.
