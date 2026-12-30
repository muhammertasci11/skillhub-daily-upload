<div align="center">

<img src="docs/icon.png" width="96" height="96" alt="SkillHub Daily Upload" />

# SkillHub Daily Upload

**A Gumroad catalog uploader that works through a list of MCP skills ten at a time on a daily schedule, and commits its ledger back to the repository after every single skill.**

[![License: MIT](https://img.shields.io/github/license/muhammertasci11/skillhub-daily-upload?style=flat-square&label=license)](LICENSE)
![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-1b6a61?style=flat-square)
![Catalog: 832 entries](https://img.shields.io/badge/catalog-832%20entries-99331f?style=flat-square)
![Tests: 14 passing](https://img.shields.io/badge/tests-14%20passing-1b6a61?style=flat-square)

[Website](https://muhammertasci11.github.io/skillhub-daily-upload/) &nbsp;·&nbsp; [Repository](https://github.com/muhammertasci11/skillhub-daily-upload) &nbsp;·&nbsp; [Issues](https://github.com/muhammertasci11/skillhub-daily-upload/issues)

**English** &nbsp;·&nbsp; [Türkçe](README.tr.md) &nbsp;·&nbsp; [Deutsch](README.de.md)

</div>

<p align="center">
  <img src="docs/shots/demo.gif" width="880" alt="Terminal recording: npm run status prints 832 catalog entries, 487 uploaded, 345 failed and 0 pending; npm run dry-run prints the same totals and says nothing is pending." />
</p>

<p align="center"><sub>Real output of <code>npm run status</code> and <code>npm run dry-run</code> against the catalog and ledger in this repository. No network calls are made.</sub></p>

SkillHub Daily Upload is a single-file Node.js script plus a GitHub Actions workflow. The catalog lives in `skills-index.json` (832 skills, each with a folder name, display name and description) and the state lives in `upload-progress.json` (`uploaded`, `failed`, `lastRun`). On each run the script selects up to ten skills that are in neither ledger list, posts each one to Gumroad's `/v2/products` endpoint, saves the ledger after every skill, and pauses 1.5 seconds between requests. The workflow commits the updated ledger so the next run starts from the new state.

The queue is currently drained: **487 uploaded, 345 failed, 0 pending** out of 832 catalog entries. That is the real snapshot in `upload-progress.json`, last written at `2026-08-08T10:19:33.110Z`. While nothing is pending, scheduled runs print a no-op message and exit without calling the Gumroad API.

> **Official links**
>
> - Website: [muhammertasci11.github.io/skillhub-daily-upload](https://muhammertasci11.github.io/skillhub-daily-upload/)
> - Code: [github.com/muhammertasci11/skillhub-daily-upload](https://github.com/muhammertasci11/skillhub-daily-upload)
> - Raw data: [`skills-index.json`](skills-index.json) · [`upload-progress.json`](upload-progress.json)
> - Workflow: [`.github/workflows/daily-upload.yml`](.github/workflows/daily-upload.yml)

## Why SkillHub Daily Upload

- **State is a file in the repository.** There is no database, no server and no hidden cursor. With the catalog and the ledger in front of you, you can compute the exact queue with a set difference.
- **Every skill is checkpointed.** `saveProgress()` rewrites the ledger after each request, so a run that dies halfway keeps everything it already finished.
- **The tool is honest about an empty queue.** A drained queue is reported as drained — `--status` shows 0 pending, `--dry-run` says nothing would be called, and the upload loop returns before creating an HTTP request. It no longer claims that all 832 skills were uploaded.
- **Zero dependencies.** Only Node.js built-ins: `fs`, `path`, `https`, `URLSearchParams`. `package.json` declares no dependencies, so the Actions install step has nothing to pull in.
- **Read-only inspection is free.** `--status` and `--dry-run` never write files and never call the Gumroad API; a test asserts the ledger stays byte-for-byte identical.
- **A real test suite.** Fourteen `node:test` cases cover argument parsing, ledger summaries, status/dry-run formatting, progress file writes, the drained-queue path and CLI behavior.

## Quick start

Requires **Node.js 18 or newer**. No `npm install` is needed.

```bash
git clone https://github.com/muhammertasci11/skillhub-daily-upload.git
cd skillhub-daily-upload

npm run status     # catalog + ledger totals, read-only
npm run dry-run    # next batch preview, read-only
npm test           # 14 node:test cases
```

A real upload takes a Gumroad access token as the **positional argument**:

```bash
node daily-uploader.js "$GUMROAD_ACCESS_TOKEN"
```

PowerShell:

```powershell
node daily-uploader.js $env:GUMROAD_ACCESS_TOKEN
```

The script itself reads no environment variables. In GitHub Actions the token comes from the `GUMROAD_ACCESS_TOKEN` repository secret and is passed on the command line by the workflow.

> **This repository will not upload anything right now.** Pending is 0, so even a correctly invoked real run prints a no-op message. To try an actual upload you need your own Gumroad token and at least one pending skill (see [Retrying failed skills](#retrying-failed-skills)).

## The ledger right now

| Measure | Count | Notes |
|---|---:|---|
| Catalog entries | 832 | `skills-index.json` |
| Uploaded (in catalog) | 487 | 58.5% of the catalog |
| Failed (in catalog) | 345 | 41.5% of the catalog |
| Pending | 0 | in neither ledger list |
| Raw `uploaded` records | 488 | one extra name, `TestA`, is not in the catalog |
| Last run | `2026-08-08T10:19:33.110Z` | `lastRun` in `upload-progress.json` |

`uploaded` and `failed` never overlap in the current data, and every catalog entry is in exactly one of them. `TestA` is a leftover progress record with no matching entry in `skills-index.json`; the CLI counts catalog membership (487) and reports the orphan separately.

## How it works

```mermaid
flowchart TD
    C["cron 0 10 * * * UTC<br/>or workflow_dispatch"] --> W["GitHub Actions<br/>Daily Gumroad Upload"]
    W --> L["Load skills-index.json<br/>and upload-progress.json"]
    L --> P{"Pending skills?"}
    P -- "0" --> N["Print no-op message<br/>no API request"]
    P -- "1-10+" --> B["Take first 10 pending<br/>in catalog order"]
    B --> U["POST /v2/products<br/>one skill at a time"]
    U -- "success + short_url" --> OK["push folder name to uploaded"]
    U -- "error / timeout / bad JSON" --> ER["push folder name to failed"]
    OK --> S["saveProgress after each skill<br/>then wait 1.5 s"]
    ER --> S
    S --> M{"More skills in batch?"}
    M -- "yes" --> U
    M -- "no" --> G{"Ledger changed?"}
    G -- "yes" --> CM["Commit and push<br/>Update upload progress [skip ci]"]
    G -- "no" --> E["End of run"]
```

1. **Trigger.** The workflow runs on `schedule: cron '0 10 * * *'` (10:00 UTC) and on manual `workflow_dispatch`.
2. **Checkout.** `actions/checkout@v4` checks out the default branch; `actions/setup-node@v4` installs Node 20. The workflow runs `npm install --omit=dev --ignore-scripts` (with zero dependencies this installs nothing) and then `node daily-uploader.js ${{ secrets.GUMROAD_ACCESS_TOKEN }}`.
3. **Select.** `summarize()` builds sets from `uploaded` and `failed`, filters the catalog to entries in neither, and `runUpload()` slices the first 10. If the slice is empty, it prints:
   ```text
   No pending skills. 487 uploaded, 345 failed in a 832-entry catalog.
   Nothing to upload. Remove a skill from "failed" in upload-progress.json to retry it.
   ```
   and returns before any HTTP request.
4. **Request.** One `POST https://api.gumroad.com/v2/products` per skill with four form fields: `access_token`, `name` (`MCP Skill: <name>`), `price` (`700`), `description` (`desc`, or `MCP integration skill for <name>` if empty). The request has a 30-second timeout.
5. **Record.** A response counts as success only when it parses as JSON with `success: true` and a non-empty `product.short_url`; that URL is logged after a check mark. Anything else — non-2xx, Gumroad error JSON, invalid JSON, timeout — is pushed to `failed` and logged with a cross. The ledger is saved after every skill and the loop pauses 1.5 seconds.
6. **Commit.** If `upload-progress.json` changed, the workflow commits it as `Update upload progress [skip ci]` and pushes with the job's `GITHUB_TOKEN`. Because the workflow only triggers on `schedule` and `workflow_dispatch`, this push does not re-trigger it.

### What the schedule does and does not guarantee

- 10:00 UTC is when GitHub *schedules* the job; scheduled runs can start later, especially at popular times.
- GitHub disables scheduled workflows in repositories with no activity for 60 days. The workflow was re-enabled on 30 December 2026 after an inactivity disable; check the Actions tab for its current state.
- A drained queue means scheduled runs are safe no-ops. They still run, print the no-op message and exit 0.
- The workflow file pins `actions/checkout@v4`, `actions/setup-node@v4` and Node 20. Upgrading those pins requires pushing a workflow change from a token with `workflow` scope.

## Features

| Feature | Behaviour |
|---|---|
| Catalog | 832 skills read from `skills-index.json`; every entry has `dirName`, `name` and a non-empty `desc` |
| Batch limit | `DAILY_LIMIT = 10`, fixed in code |
| Price | `PRODUCT_PRICE = '700'` (Gumroad minor units → US$7.00) |
| Pacing | 1.5 s pause after every skill, success or failure |
| Timeout | 30 s per request |
| Checkpointing | Ledger written after every skill, including successes, failures and timeouts |
| Failure isolation | One failed skill never stops the remaining batch |
| Retries | None automatically; remove a name from `failed` to requeue it |
| Modes | real upload, `--status`, `--dry-run`, `--help` |
| Dependencies | none — Node.js 18+ built-ins only |
| Tests | 14 `node:test` cases, `npm test` |
| Token | positional CLI argument; `GUMROAD_ACCESS_TOKEN` secret in Actions; sent only in the HTTPS form body |

## Screenshots

| | |
|---|---|
| ![Landing page hero](docs/shots/landing-hero.png) | ![Landing page catalog](docs/shots/landing-catalog.png) |
| Landing page — editorial ledger design in English and Turkish, with light and dark themes | All 832 real catalog entries searchable and filterable by ledger status |
| ![Terminal status output](docs/shots/status-terminal.png) | ![Terminal dry-run output](docs/shots/dryrun-terminal.png) |
| `npm run status` — catalog, uploaded, failed, pending, last run and the orphan note | `npm run dry-run` — next-batch preview, or a clear message when the queue is drained |
| ![Mobile landing page](docs/shots/landing-mobile.png) | ![Animated terminal demo](docs/shots/demo.gif) |
| The landing page at 390 px, no horizontal overflow | The demo recording embedded on the landing page |

The terminal captures come from the real files at commit `98d8592`. The landing page screenshots were captured from the built `docs/` site at 1440×900 and 390×844 with reduced motion enabled.

## Architecture

```text
skillhub-daily-upload/
├── daily-uploader.js            # CLI, Gumroad request, ledger logic (~311 lines)
├── skills-index.json            # catalog: 832 × { dirName, name, desc }
├── upload-progress.json         # ledger: { uploaded[], failed[], lastRun }
├── package.json                 # scripts, engines, zero dependencies
├── test/
│   └── uploader.test.js         # 14 node:test cases
├── .github/workflows/
│   └── daily-upload.yml         # schedule + manual dispatch + ledger commit
├── docs/                        # GitHub Pages site (self-contained, no external requests)
│   ├── index.html               # landing page: EN/TR, embedded searchable catalog
│   ├── icon.png · og.png        # 512 px icon, 1200×630 social card
│   ├── robots.txt · sitemap.xml · .nojekyll
│   └── shots/                   # real captures and demo.gif
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

### `skills-index.json`

```json
[
  {
    "dirName": "-21risk-automation",
    "name": "-21risk-automation",
    "desc": "Automate 21risk tasks via Rube MCP (Composio). Always search tools first for current schemas."
  }
]
```

`dirName` is the identity used in the ledger. `name` is the display name sent to Gumroad (64 of 832 entries differ from their folder name). `desc` is sent as the product description.

### `upload-progress.json`

```json
{
  "uploaded": ["acculynx-automation", "accredible-certificates-automation", "…"],
  "failed": ["active-campaign-automation", "addresszen-automation", "…"],
  "lastRun": "2026-08-08T10:19:33.110Z"
}
```

### `daily-uploader.js`

| Export | Purpose |
|---|---|
| `parseArgs(argv)` | Parses `--status`, `--dry-run`, `--help` and at most one token; rejects unknown flags and conflicting modes |
| `loadProgress(file)` / `saveProgress(progress, file)` | Reads with defaults; saves pretty JSON with trailing newline and updates `lastRun` |
| `getCatalog(file)` | Parses `skills-index.json` |
| `summarize(catalog, progress)` | Catalog counts, pending skill objects, raw progress counts and orphan records |
| `formatStatus` / `formatDryRun` / `formatHelp` | Human-readable CLI output |
| `uploadProduct(skill, token)` | Single form-encoded POST with timeout; resolves to `short_url` or rejects |
| `runUpload(catalog, progress, token, file)` | Loops the batch, saves after each skill, returns `{ uploaded, failed, remaining }` |
| `main(argv)` | CLI entry point; only runs when the file is executed directly |

## Command reference

| Command | Calls Gumroad? | Writes files? | Behaviour |
|---|---|---|---|
| `node daily-uploader.js --status` | No | No | Prints catalog, uploaded, failed, pending, last run and orphan notes, then a next-step hint |
| `node daily-uploader.js --dry-run` | No | No | Prints totals and either the next up-to-10 skills or the drained-queue message |
| `node daily-uploader.js --help` | No | No | Usage, files and token notes |
| `node daily-uploader.js <token>` | Only if pending > 0 | Yes | Uploads up to 10 pending skills, saving after each |
| `npm run status` / `npm run dry-run` / `npm test` | No | No | Package script shortcuts |
| `node --check daily-uploader.js` | No | No | Syntax check |

Actual `--status` output in this snapshot:

```text
SkillHub Daily Upload — status

  Catalog    832 skills
  Uploaded   487 in catalog (488 progress records)
  Failed     345 in catalog (345 progress records)
  Pending    0
  Last run   2026-08-08T10:19:33.110Z
  Note       1 uploaded record(s) not in the catalog: TestA

No pending skills. To retry a failed skill, remove it from "failed" in upload-progress.json.
```

Exit codes: `0` for `--status`, `--dry-run`, `--help` and completed runs (including drained no-ops); `1` for unknown flags, conflicting modes, more than one positional argument or a missing token. Run errors are recorded per skill rather than aborting the batch.

## The Gumroad request

```http
POST /v2/products HTTP/1.1
Host: api.gumroad.com
Content-Type: application/x-www-form-urlencoded
Content-Length: <computed from the encoded body>

access_token=<GUMROAD_ACCESS_TOKEN>&name=MCP+Skill%3A+<name>&price=700&description=<desc>
```

- `price=700` is in Gumroad's minor currency unit, i.e. **US$7.00**.
- `name` is exactly `MCP Skill: ${skill.name}`.
- `description` is `skill.desc`; if it were empty the code falls back to `MCP integration skill for ${skill.name}`. Every catalog entry currently has a description.
- The body is built with `URLSearchParams`, so names and descriptions are form-encoded.
- Success requires valid JSON, `json.success` truthy and `json.product.short_url` present. A JSON error message is surfaced as `Error: <message>`; a non-JSON body becomes `Invalid response (HTTP <code>): <first 100 chars>`; a timeout becomes `Request timed out after 30s`.

## Retrying failed skills

Failed skills are never retried automatically. The ledger file is the control:

1. Open `upload-progress.json`.
2. Remove the folder name from `"failed"` (or replace the whole array with `[]` to requeue all 345).
3. The next run treats removed names as pending and takes the first ten in catalog order.

There is no `--limit` flag; the batch cap is the `DAILY_LIMIT` constant. There is no stored failure reason: error text only goes to the stdout/stderr of the run that hit it, and old Actions logs expire. Duplicate protection is also not absolute: if the process dies after Gumroad creates a product but before `saveProgress()` runs, the next run sends that skill again, because the request uses no idempotency key and does not query existing products.

## Tests

```bash
npm test
# 14 tests, 14 pass
```

The suite uses `node:test` and `node:assert/strict`. It covers:

- argument parsing: status, dry-run, help, a token, conflicting modes, unknown flags, multiple tokens;
- `summarize()`: catalog counts, priority of uploaded over failed, lastRun passthrough, orphan uploaded and failed records;
- `formatStatus()` / `formatDryRun()` / `formatHelp()`: drained vs pending output, next-batch slicing, no-write guarantee message;
- progress I/O: defaults for a missing file, save format, trailing newline, updated `lastRun`;
- `runUpload()`: drained queue returns zeroes without touching network or disk;
- CLI subprocess checks: `--status` and `--dry-run` leave `upload-progress.json` byte-identical; missing token and unknown flags exit 1.

The tests run locally. No CI workflow is committed yet; see [Roadmap](#roadmap).

## FAQ

<details>
<summary><strong>Is anything uploading right now?</strong></summary>

No. Pending is 0. Scheduled runs print the no-op message and do not call Gumroad. That changes only if a failed entry is removed from `"failed"` or the catalog gains an entry that has no ledger record.
</details>

<details>
<summary><strong>Why are there 345 failed entries and 0 pending?</strong></summary>

Every catalog entry not present in `uploaded` is recorded in `failed`. Since the uploader does not retry failures on its own, there is nothing left in the pending set. The `failed` list is the only record of those attempts; the error messages were printed in the job logs and are not stored in the JSON.
</details>

<details>
<summary><strong>What is <code>TestA</code>?</strong></summary>

An uploaded record in `upload-progress.json` that has no matching entry in `skills-index.json`. The raw `uploaded` array therefore has 488 names while 487 catalog entries are uploaded. `--status` reports the orphan on its own line, and the landing page shows 488 raw records next to 487 in-catalog uploads.
</details>

<details>
<summary><strong>How do I restart all failed uploads?</strong></summary>

Set `"failed": []` in `upload-progress.json`, commit it, and let the schedule run — or start the workflow manually from the Actions tab. All 345 entries become pending and are worked through ten per run. Make sure your Gumroad token is valid and the secret is set before doing this.
</details>

<details>
<summary><strong>Can the same skill be uploaded twice?</strong></summary>

Yes, in a narrow window. Saving happens after each request completes, not before, and no idempotency key is sent. If Gumroad creates the product and the process then fails before the ledger write, the skill remains pending and the next run tries it again. Duplicate names would need to be cleaned up in Gumroad by hand.
</details>

<details>
<summary><strong>Does the cron guarantee a run at 10:00 every day?</strong></summary>

No. `0 10 * * *` is UTC, and GitHub can delay scheduled workflows. GitHub also disables schedules after 60 days without repository activity; the workflow was re-enabled on 30 December 2026. `workflow_dispatch` lets you start it at any time if the workflow is enabled.
</details>

<details>
<summary><strong>Why does the workflow commit say <code>[skip ci]</code>?</strong></summary>

It is a convention to tell CI systems not to run for the progress commit. This repository's workflow only triggers on `schedule` and `workflow_dispatch`, so the push would not trigger it either way. Any future CI workflow that triggers on `push` should explicitly ignore `[skip ci]` commits or progress-only changes.
</details>

<details>
<summary><strong>How is the token handled?</strong></summary>

The token is never stored in the repository. The workflow injects the `GUMROAD_ACCESS_TOKEN` secret as a CLI argument, and the script sends it in the HTTPS form body to `api.gumroad.com`. The script does not print the token. GitHub masks registered secrets in logs, but avoid running with a token in a shell whose command history or process list you do not control.
</details>

<details>
<summary><strong>Why is the price 700?</strong></summary>

Gumroad's API takes prices in minor units, so `700` is US$7.00. It is the `PRODUCT_PRICE` constant in `daily-uploader.js`. Changing it is a code change and only affects requests sent after the change; existing products keep their price.
</details>

<details>
<summary><strong>Can I use it with a different catalog?</strong></summary>

Yes, if it is also a Gumroad products list. Replace the two JSON files keeping the same shapes, keep the script in the same directory (paths are relative to `__dirname`), and edit the endpoint, price or batch limit constants if needed. Run `npm test` afterwards: several tests read the real catalog and ledger only for CLI checks, while unit tests use synthetic fixtures.
</details>

## Roadmap

- Record a short failure reason next to each failed skill (for example `{ "dirName": "…", "error": "…" }`) instead of a bare name, with migration for the 345 existing entries.
- Add an optional `--limit N` flag while keeping the workflow's default at 10.
- Commit a CI workflow that runs `node --check` and `npm test` on pushes, and upgrade the upload workflow to current `actions/checkout` / `actions/setup-node` releases once a token with `workflow` scope is available.
- Add a dry-run guard for duplicate names by optionally listing existing Gumroad products before uploading.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first — it covers local setup, the test command and the rules for touching the catalog and ledger. Security reports should follow [SECURITY.md](SECURITY.md).

## Languages

- **English** — this file
- **Türkçe** — [README.tr.md](README.tr.md)
- **Deutsch** — [README.de.md](README.de.md)

The landing page at [muhammertasci11.github.io/skillhub-daily-upload](https://muhammertasci11.github.io/skillhub-daily-upload/) is bilingual (English / Türkçe) and switches without reloading.

## Author

**Muhammer Taşçı** — software developer, mechatronics engineering student.

- Website: [muhammertasci11.github.io](https://muhammertasci11.github.io/)
- GitHub: [@muhammertasci11](https://github.com/muhammertasci11)

## License

MIT — see [LICENSE](LICENSE).
