const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const SCRIPT = path.join(ROOT, 'daily-uploader.js');
const PROGRESS_FILE = path.join(ROOT, 'upload-progress.json');

const {
  DAILY_LIMIT,
  PRODUCT_PRICE,
  parseArgs,
  loadProgress,
  saveProgress,
  summarize,
  formatStatus,
  formatDryRun,
  formatHelp,
  runUpload
} = require(SCRIPT);

const catalogFixture = [
  { dirName: 'alpha-automation', name: 'alpha-automation', desc: 'Alpha skill' },
  { dirName: 'beta-automation', name: 'beta-automation', desc: 'Beta skill' },
  { dirName: 'gamma-automation', name: 'gamma-automation', desc: 'Gamma skill' },
  { dirName: 'delta-automation', name: 'delta-automation', desc: 'Delta skill' }
];

test('parseArgs accepts the upload mode, status, dry-run and help', () => {
  assert.deepEqual(parseArgs(['tok_123']), { mode: 'upload', token: 'tok_123', limit: DAILY_LIMIT, help: false });
  assert.equal(parseArgs(['--status']).mode, 'status');
  assert.equal(parseArgs(['--dry-run']).mode, 'dry-run');
  assert.equal(parseArgs(['--help']).help, true);
  assert.equal(parseArgs(['-h']).help, true);
});

test('parseArgs rejects unknown, duplicate and overlong arguments', () => {
  assert.throws(() => parseArgs(['--wat']), /Unknown option/);
  assert.throws(() => parseArgs(['--status', '--dry-run']), /one of/);
  assert.throws(() => parseArgs(['one', 'two']), /one token/);
});

test('summarize follows the same skip rules as the uploader', () => {
  const progress = {
    uploaded: ['alpha-automation', 'TestA'],
    failed: ['beta-automation', 'gamma-automation', 'ghost-automation'],
    lastRun: '2026-08-08T10:19:33.110Z'
  };
  const s = summarize(catalogFixture, progress);

  assert.equal(s.catalog, 4);
  assert.equal(s.uploaded, 1);
  assert.equal(s.failed, 2);
  assert.equal(s.pending, 1);
  assert.deepEqual(s.pendingSkills.map((skill) => skill.dirName), ['delta-automation']);
  assert.deepEqual(s.orphanUploaded, ['TestA']);
  assert.deepEqual(s.orphanFailed, ['ghost-automation']);
  assert.equal(s.progressUploaded, 2);
  assert.equal(s.progressFailed, 3);
});

test('an uploaded entry wins over a duplicate failed entry', () => {
  const progress = { uploaded: ['alpha-automation'], failed: ['alpha-automation'] };
  const s = summarize(catalogFixture, progress);
  assert.equal(s.uploaded, 1);
  assert.equal(s.failed, 0);
  assert.equal(s.pending, 3);
});

test('formatStatus reports counts, orphans and the retry hint', () => {
  const out = formatStatus(catalogFixture, {
    uploaded: ['alpha-automation', 'TestA'],
    failed: ['beta-automation', 'gamma-automation'],
    lastRun: '2026-08-08T10:19:33.110Z'
  });
  assert.match(out, /Catalog\s+4 skills/);
  assert.match(out, /Uploaded\s+1 in catalog \(2 progress records\)/);
  assert.match(out, /Failed\s+2 in catalog \(2 progress records\)/);
  assert.match(out, /Pending\s+1/);
  assert.match(out, /not in the catalog: TestA/);
  assert.match(out, /Next batch: 1 of 1 pending skills/);
});

test('formatStatus handles an empty ledger', () => {
  const out = formatStatus(catalogFixture, { uploaded: [], failed: [], lastRun: null });
  assert.match(out, /Last run\s+never/);
  assert.match(out, /Next batch: 4 of 4 pending skills/);
});

test('formatDryRun lists the next batch and never claims to send requests', () => {
  const out = formatDryRun(catalogFixture, { uploaded: ['alpha-automation'], failed: ['beta-automation'] });
  assert.match(out, /Catalog: 4 skills · uploaded 1 · failed 1 · pending 2/);
  assert.match(out, /Would upload 2 of 2 pending skills/);
  assert.match(out, /\+ gamma-automation/);
  assert.match(out, /no requests sent, no files changed/);
});

test('formatDryRun explains the drained queue', () => {
  const progress = {
    uploaded: ['alpha-automation', 'beta-automation', 'gamma-automation'],
    failed: ['delta-automation']
  };
  const out = formatDryRun(catalogFixture, progress);
  assert.match(out, /Nothing pending/);
  assert.match(out, /without calling the Gumroad API/);
});

test('formatHelp documents every mode', () => {
  const out = formatHelp();
  assert.match(out, /--dry-run/);
  assert.match(out, /--status/);
  assert.match(out, /--help/);
  assert.match(out, /GUMROAD_ACCESS_TOKEN/);
});

test('loadProgress falls back to an empty ledger and tolerates missing arrays', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skillhub-test-'));
  try {
    const missing = path.join(dir, 'missing.json');
    assert.deepEqual(loadProgress(missing), { uploaded: [], failed: [], lastRun: null });

    const partial = path.join(dir, 'partial.json');
    fs.writeFileSync(partial, JSON.stringify({ uploaded: ['a'] }));
    assert.deepEqual(loadProgress(partial), { uploaded: ['a'], failed: [], lastRun: null });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('saveProgress writes the ledger with a new lastRun', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skillhub-test-'));
  try {
    const file = path.join(dir, 'progress.json');
    const progress = { uploaded: ['a'], failed: [], lastRun: null };
    saveProgress(progress, file);
    const written = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.deepEqual(written.uploaded, ['a']);
    assert.ok(!Number.isNaN(Date.parse(written.lastRun)));
    assert.ok(fs.readFileSync(file, 'utf8').endsWith('\n'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('runUpload with a drained queue makes no changes and returns zeros', async () => {
  const progress = {
    uploaded: catalogFixture.map((skill) => skill.dirName),
    failed: [],
    lastRun: '2026-08-08T10:19:33.110Z'
  };
  const logs = [];
  const originalLog = console.log;
  console.log = (...args) => logs.push(args.join(' '));
  try {
    const result = await runUpload(catalogFixture, progress, 'unused-token', path.join(os.tmpdir(), 'never-written.json'));
    assert.deepEqual(result, { uploaded: 0, failed: 0, remaining: 0 });
  } finally {
    console.log = originalLog;
  }
  assert.match(logs.join('\n'), /No pending skills/);
  assert.equal(progress.uploaded.length, catalogFixture.length);
});

test('CLI --status and --dry-run run cleanly and do not touch the progress file', () => {
  const before = fs.readFileSync(PROGRESS_FILE);
  const status = execFileSync(process.execPath, [SCRIPT, '--status'], { encoding: 'utf8' });
  const dryRun = execFileSync(process.execPath, [SCRIPT, '--dry-run'], { encoding: 'utf8' });
  const after = fs.readFileSync(PROGRESS_FILE);

  assert.match(status, /^SkillHub Daily Upload — status/);
  assert.match(status, /Catalog\s+\d+ skills/);
  assert.match(dryRun, /^=== Daily Upload: dry run ===/);
  assert.deepEqual(after, before);

  const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills-index.json'), 'utf8'));
  const progress = JSON.parse(before.toString('utf8'));
  const live = summarize(catalog, progress);
  assert.equal(live.uploaded + live.failed + live.pending, live.catalog);
  assert.equal(PRODUCT_PRICE, '700');
});

test('CLI exits non-zero when the token is missing or an option is unknown', () => {
  const noToken = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8' });
  assert.equal(noToken.status, 1);
  assert.match(noToken.stderr, /Usage:/);

  const badFlag = spawnSync(process.execPath, [SCRIPT, '--nope'], { encoding: 'utf8' });
  assert.equal(badFlag.status, 1);
  assert.match(badFlag.stderr, /Unknown option/);
});
