# Security Policy

## Supported versions

Security fixes land on the `main` branch. Reproduce a report on the latest `main` before submitting it.

## Reporting a vulnerability

Please do not open a public issue for a vulnerability.

Use GitHub's private vulnerability reporting on this repository: open the **Security** tab and choose **Report a vulnerability**. If that option is unavailable, open a minimal issue asking for a private contact channel, without technical details or exploit steps.

Include what you tested (the CLI, the workflow, the landing page, the ledger files), steps to reproduce, the impact you expect and, if you have one, a suggested fix. We will acknowledge the report as soon as possible and keep you updated until it is resolved.

## Scope and design

SkillHub Daily Upload is a public repository with a scheduled GitHub Actions workflow that creates products on Gumroad. This is the security model as shipped:

- **The access token is a live credential.** The workflow reads `GUMROAD_ACCESS_TOKEN` from repository secrets and passes it to `daily-uploader.js` as a positional command-line argument. The script sends it in the HTTPS form body to `api.gumroad.com` and does not print it. On a shared local machine, command-line arguments can be visible to other processes and remain in shell history; prefer an environment variable supplied by your shell or a secret manager and avoid pasting tokens into terminals you do not control. GitHub masks registered secrets in Actions logs, but a leaked token should be revoked and rotated in Gumroad immediately.
- **The workflow can change live Gumroad products.** Anyone who can push to `main`, run `workflow_dispatch`, modify `.github/workflows/daily-upload.yml` or edit `upload-progress.json` can cause uploads on the next run. The job uses the repository's `GUMROAD_ACCESS_TOKEN` secret and `GITHUB_TOKEN` with `permissions: contents: write`. Pull requests from forks do not receive repository secrets. Protect the `main` branch and review changes to the workflow, `daily-uploader.js`, the catalog and the ledger before merging.
- **The ledger and catalog are public.** `upload-progress.json` and `skills-index.json` are committed in full. Do not add private or customer data to them. They contain product folder names and display names, not Gumroad tokens or private API responses.
- **The landing page is static.** `docs/index.html` has no server-side code and no external scripts, fonts or trackers. The embedded catalog is rendered with DOM `textContent`, not HTML injection. The Turkish translation table is the only place where static HTML strings are applied with `innerHTML`; keep it free of interpolated data.
- **No server or database.** The project runs on GitHub Actions and GitHub Pages. GitHub's own platform security is outside this repository's scope.

### Known limitations, not vulnerabilities

The following are documented behaviour and known limits:

- No automatic retries: failed skills stay in `failed` until a human removes them.
- No stored failure reasons: error messages exist only in the job log.
- No idempotency key or duplicate-name check: a crash between Gumroad accepting a product and the ledger write can lead to a second product on the next run.
- The access token is passed as a positional argument to the script, visible to the local process list while the command runs.
- The workflow still pins `actions/checkout@v4`, `actions/setup-node@v4` and Node 20; updates require a token with `workflow` scope.
- Scheduled workflows can start late and GitHub disables schedules after 60 days without repository activity.

Reports that show a concrete new way to abuse any of these, especially token exposure or unauthorised uploads, are welcome and will be treated as hardening work.

### Out of scope

Vulnerabilities in Gumroad, GitHub or a contributor's local machine; findings that require the attacker to already control the repository, a maintainer's GitHub account, the Actions runner or the Gumroad account; reports produced only by automated scanners without demonstrated impact on this project; and missing hardening headers on GitHub Pages that are controlled by GitHub rather than the repository.
