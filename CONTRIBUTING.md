# Contributing to SkillHub Daily Upload

Bug reports, documentation fixes and pull requests are welcome. English and Turkish are both fine.

## Issues

- Search the [existing issues](https://github.com/muhammertasci11/skillhub-daily-upload/issues) first.
- Say what you ran (`npm run status`, `npm run dry-run`, `npm test`, a real upload command), what you expected and what happened. Paste terminal output, but remove tokens, personal paths and anything else private before posting.
- Remember that a real upload changes live Gumroad products and the public ledger. Never test a change to the upload path with a production token unless you are sure that is what you want.
- Report security problems privately as described in [SECURITY.md](SECURITY.md), not in a public issue.

## Development setup

Requirements: **Node.js 18 or newer**. There are no dependencies, so do not run `npm install`; if an editor or tool creates a `package-lock.json`, check whether it belongs in your change.

```bash
git clone https://github.com/muhammertasci11/skillhub-daily-upload.git
cd skillhub-daily-upload

npm run status     # read-only ledger overview
npm run dry-run    # read-only next-batch preview
npm test           # node --test
node --check daily-uploader.js
```

Never commit a Gumroad token, an `.env` file, `node_modules/` or a `package-lock.json` that came from an accidental install.

## Changing the uploader

- `daily-uploader.js` is CommonJS and uses only Node.js built-ins (`fs`, `path`, `https`, `URLSearchParams`). Do not add a runtime dependency for a small convenience; the zero-dependency, no-install workflow is deliberate.
- Keep the constants meaningful: `DAILY_LIMIT = 10`, `PRODUCT_PRICE = '700'`, `REQUEST_TIMEOUT_MS = 30000`, `PAUSE_MS = 1500`.
- `--status` and `--dry-run` must remain strictly read-only: no API calls, no file writes, not even an updated `lastRun`. The test suite checks that the ledger bytes do not change.
- A drained queue must return before any request is created. Do not replace that with a check inside the request loop.
- Preserve the success condition: valid JSON, `success` truthy and a non-empty `product.short_url`. Anything else is a failure and must be recorded in `failed`.
- `saveProgress()` runs after every skill. Do not move it after the loop, even for speed.
- Exported helpers are used by the tests. If you change a signature or output string, update the tests and this documentation in the same pull request.
- Keep error text free of the access token. The form body contains it; logs and stored messages must not.

## Changing the catalog or ledger

- `skills-index.json` entries are `{ "dirName": "…", "name": "…", "desc": "…" }`. `dirName` is the identity used by the ledger; `name` is what Gumroad displays. Do not rename a `dirName` without migrating both `uploaded` and `failed`.
- `upload-progress.json` holds `uploaded`, `failed` and `lastRun`. `uploaded` currently contains 488 records, including `TestA`, which is not in the catalog; that orphan is documented and should not be removed as a drive-by cleanup.
- Emptying `failed` requeues all 345 failed skills. That is a deliberate operational action, not a documentation change. Do not include it in an unrelated pull request.
- If you add catalog entries, keep descriptions non-empty and make sure they are shipped in the same commit as any landing-page catalog data update.

## Changing the workflow

- `.github/workflows/daily-upload.yml` runs on `schedule` and `workflow_dispatch`, uses the `GUMROAD_ACCESS_TOKEN` secret, and commits `upload-progress.json` with the job's `GITHUB_TOKEN` (`permissions: contents: write`).
- Pushing workflow edits requires a GitHub token with the `workflow` scope, which the usual `gh` login in this project does not have. Open the pull request and let the maintainer apply the workflow change, or use a suitably scoped token if you have one.
- Keep the secret quoted or safely passed; do not echo it, do not pass it to third-party actions, and do not widen `permissions`.
- The commit message convention is `Update upload progress [skip ci]`. The current workflow has no `push` trigger; if a CI workflow is added, make it ignore `[skip ci]` progress commits.

## Changing the landing page

- `docs/` is a self-contained static site served by GitHub Pages. Keep it free of external fonts, scripts, analytics and images.
- `docs/index.html` embeds all 832 catalog entries in `<script id="catalog-data" type="application/json">` as `[name, dirName, status]` rows and renders them with DOM text nodes. If the catalog or ledger changes, rebuild that embedded data and update the hard-coded counts in the page and READMEs together.
- English strings live in the markup and Turkish strings live in the inline dictionary. Every `data-t` key needs a Turkish counterpart; `data-t-html` values are trusted static markup and must not contain user data.
- Keep both themes readable, preserve keyboard focus handling and `prefers-reduced-motion`, and check 1440 px and 390 px widths with no horizontal overflow.

## Pull requests

- Keep one topic per pull request. Open an issue first for changes to upload semantics, the ledger schema or the workflow.
- Run `node --check daily-uploader.js` and `npm test` before opening the pull request and paste the result.
- For landing-page changes, include before/after screenshots at desktop and mobile widths and say which checks you ran (language toggle, catalog filters, empty state, lightbox, keyboard).
- Do not include real Gumroad tokens, product URLs from private data, or unrelated generated files.
- By contributing, you agree that your changes are licensed under the MIT license.
