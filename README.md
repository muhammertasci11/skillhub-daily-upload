# SkillHub Daily Upload

Lists a large skill catalog on Gumroad ten products at a time, on a daily schedule, so the whole catalog can go up without a burst of API calls.

## How it works

| File | |
|---|---|
| `skills-index.json` | the catalog — one entry per skill, with `dirName`, `name` and `desc` |
| `daily-uploader.js` | takes the next ten entries that are not in the progress file, creates a product for each, records the result |
| `upload-progress.json` | `uploaded`, `failed` and `lastRun` |
| `.github/workflows/daily-upload.yml` | runs the uploader at 10:00 UTC, then commits the progress file back with `[skip ci]` |

A product is created with `POST /v2/products`: the skill name as `MCP Skill: <name>`, the description from the index, and a fixed price. Each request is followed by a 1.5 s pause, and the progress file is written after every product, so a run that dies halfway keeps what it finished.

## Running it

```bash
node daily-uploader.js <gumroad_access_token>
```

The workflow reads the token from the `GUMROAD_ACCESS_TOKEN` repository secret.

## Retrying a failure

An entry that fails is moved to `failed` and skipped on later runs, so one bad record cannot block the queue. Remove it from `failed` in `upload-progress.json` to try it again.

## Author

[Muhammer Taşçı](https://muhammertasci11.github.io/) — software developer, mechatronics engineering student.

## License

MIT - see [LICENSE](LICENSE).
