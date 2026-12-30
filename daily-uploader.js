#!/usr/bin/env node
// Daily Gumroad uploader — lists up to 10 pending skills per run.
// Catalog: skills-index.json (dirName, name, desc).
// Ledger:  upload-progress.json (uploaded, failed, lastRun).
// Built for GitHub Actions; needs only Node.js built-ins.

const fs = require('fs');
const path = require('path');
const https = require('https');

const INDEX_FILE = path.join(__dirname, 'skills-index.json');
const PROGRESS_FILE = path.join(__dirname, 'upload-progress.json');
const DAILY_LIMIT = 10;
const API_HOST = 'api.gumroad.com';
const API_PATH = '/v2/products';
const PRODUCT_PRICE = '700';
const REQUEST_TIMEOUT_MS = 30000;
const PAUSE_MS = 1500;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArgs(argv) {
  const opts = { mode: 'upload', token: null, limit: DAILY_LIMIT, help: false };
  const positional = [];

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--status') {
      if (opts.mode !== 'upload') throw new Error('Use only one of --status or --dry-run.');
      opts.mode = 'status';
    } else if (arg === '--dry-run') {
      if (opts.mode !== 'upload') throw new Error('Use only one of --status or --dry-run.');
      opts.mode = 'dry-run';
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
      opts.token = arg;
    }
  }

  if (positional.length > 1) throw new Error('Expected one token argument at most.');
  return opts;
}

function loadProgress(file = PROGRESS_FILE) {
  if (!fs.existsSync(file)) {
    return { uploaded: [], failed: [], lastRun: null };
  }
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  return {
    uploaded: Array.isArray(parsed.uploaded) ? parsed.uploaded : [],
    failed: Array.isArray(parsed.failed) ? parsed.failed : [],
    lastRun: parsed.lastRun || null
  };
}

function saveProgress(progress, file = PROGRESS_FILE) {
  progress.lastRun = new Date().toISOString();
  fs.writeFileSync(file, JSON.stringify(progress, null, 2) + '\n');
}

function getCatalog(file = INDEX_FILE) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function summarize(catalog, progress) {
  const uploadedSet = new Set(progress.uploaded);
  const failedSet = new Set(progress.failed);
  const catalogIds = new Set(catalog.map((skill) => skill.dirName));

  const uploadedInCatalog = catalog.filter((skill) => uploadedSet.has(skill.dirName)).length;
  const failedInCatalog = catalog.filter(
    (skill) => !uploadedSet.has(skill.dirName) && failedSet.has(skill.dirName)
  ).length;
  const pending = catalog.filter(
    (skill) => !uploadedSet.has(skill.dirName) && !failedSet.has(skill.dirName)
  );
  const orphanUploaded = progress.uploaded.filter((id) => !catalogIds.has(id));
  const orphanFailed = progress.failed.filter((id) => !catalogIds.has(id));

  return {
    catalog: catalog.length,
    uploaded: uploadedInCatalog,
    failed: failedInCatalog,
    pending: pending.length,
    pendingSkills: pending,
    progressUploaded: progress.uploaded.length,
    progressFailed: progress.failed.length,
    orphanUploaded,
    orphanFailed,
    lastRun: progress.lastRun || null
  };
}

function formatStatus(catalog, progress) {
  const s = summarize(catalog, progress);
  const lines = [
    'SkillHub Daily Upload — status',
    '',
    `  Catalog    ${s.catalog} skills`,
    `  Uploaded   ${s.uploaded} in catalog (${s.progressUploaded} progress records)`,
    `  Failed     ${s.failed} in catalog (${s.progressFailed} progress records)`,
    `  Pending    ${s.pending}`,
    `  Last run   ${s.lastRun || 'never'}`
  ];

  if (s.orphanUploaded.length) {
    lines.push(`  Note       ${s.orphanUploaded.length} uploaded record(s) not in the catalog: ${s.orphanUploaded.join(', ')}`);
  }
  if (s.orphanFailed.length) {
    lines.push(`  Note       ${s.orphanFailed.length} failed record(s) not in the catalog: ${s.orphanFailed.join(', ')}`);
  }

  lines.push('');
  if (s.pending === 0) {
    lines.push('No pending skills. To retry a failed skill, remove it from "failed" in upload-progress.json.');
  } else {
    lines.push(`Next batch: ${Math.min(DAILY_LIMIT, s.pending)} of ${s.pending} pending skills.`);
  }
  return lines.join('\n');
}

function formatDryRun(catalog, progress, limit = DAILY_LIMIT) {
  const s = summarize(catalog, progress);
  const batch = s.pendingSkills.slice(0, limit);
  const lines = ['=== Daily Upload: dry run ==='];

  lines.push(`Catalog: ${s.catalog} skills · uploaded ${s.uploaded} · failed ${s.failed} · pending ${s.pending}`);

  if (batch.length === 0) {
    lines.push('Nothing pending. A real run would exit without calling the Gumroad API.');
    return lines.join('\n');
  }

  lines.push('');
  lines.push(`Would upload ${batch.length} of ${s.pending} pending skills:`);
  for (const skill of batch) {
    lines.push(`  + ${skill.name}`);
  }
  const remaining = s.pending - batch.length;
  lines.push('');
  lines.push(`Dry run only: no requests sent, no files changed.${remaining > 0 ? ` ${remaining} would remain.` : ''}`);
  return lines.join('\n');
}

function formatHelp() {
  return [
    'SkillHub Daily Upload',
    '',
    'Usage:',
    '  node daily-uploader.js <gumroad_access_token>   Upload the next 10 pending skills',
    '  node daily-uploader.js --dry-run                Show the next batch without API calls',
    '  node daily-uploader.js --status                 Print the catalog and progress ledger',
    '  node daily-uploader.js --help                   Show this help',
    '',
    'Files:',
    '  skills-index.json      catalog of skills (dirName, name, desc)',
    '  upload-progress.json   uploaded + failed ledgers and lastRun',
    '',
    'Notes:',
    '  No environment variables are read. The token is sent to the Gumroad API as the',
    '  access_token form field; in GitHub Actions it comes from the GUMROAD_ACCESS_TOKEN',
    '  repository secret. --status and --dry-run never write files or call the API.'
  ].join('\n');
}

async function uploadProduct(skill, token) {
  return new Promise((resolve, reject) => {
    const params = new URLSearchParams();
    params.append('access_token', token);
    params.append('name', `MCP Skill: ${skill.name}`);
    params.append('price', PRODUCT_PRICE);
    params.append('description', skill.desc || `MCP integration skill for ${skill.name}`);

    const body = params.toString();
    const req = https.request({
      hostname: API_HOST,
      path: API_PATH,
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body)
      },
      timeout: REQUEST_TIMEOUT_MS
    }, (res) => {
      let responseBody = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { responseBody += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(responseBody);
          if (json.success && json.product && json.product.short_url) {
            resolve(json.product.short_url);
          } else {
            reject(new Error(json.message || `Gumroad API error (HTTP ${res.statusCode})`));
          }
        } catch (err) {
          reject(new Error(`Invalid response (HTTP ${res.statusCode}): ${responseBody.substring(0, 100)}`));
        }
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error(`Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s`));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function runUpload(catalog, progress, token, file = PROGRESS_FILE) {
  const s = summarize(catalog, progress);

  if (s.pending === 0) {
    console.log(`No pending skills. ${s.uploaded} uploaded, ${s.failed} failed in a ${s.catalog}-entry catalog.`);
    console.log('Nothing to upload. Remove a skill from "failed" in upload-progress.json to retry it.');
    return { uploaded: 0, failed: 0, remaining: 0 };
  }

  const batch = s.pendingSkills.slice(0, DAILY_LIMIT);
  console.log(`\n=== Daily Upload: ${batch.length} skills ===`);
  console.log(`Progress: ${s.uploaded}/${s.catalog} uploaded, ${s.pending} pending`);

  let uploadedNow = 0;
  let failedNow = 0;

  for (const skill of batch) {
    try {
      const url = await uploadProduct(skill, token);
      console.log(`✓ ${skill.name} → ${url}`);
      progress.uploaded.push(skill.dirName);
      uploadedNow += 1;
    } catch (err) {
      console.error(`✗ ${skill.name}: ${err.message}`);
      progress.failed.push(skill.dirName);
      failedNow += 1;
    }
    saveProgress(progress, file);
    await sleep(PAUSE_MS);
  }

  const updated = summarize(catalog, progress);
  console.log(`\nDone for today. Total: ${updated.uploaded}/${updated.catalog} uploaded, ${updated.failed} failed.`);
  if (updated.pending > 0) {
    console.log(`${updated.pending} skills remaining (~${Math.ceil(updated.pending / DAILY_LIMIT)} days left)`);
  }
  return { uploaded: uploadedNow, failed: failedNow, remaining: updated.pending };
}

async function main(argv = process.argv.slice(2)) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    console.error('Run with --help for usage.');
    process.exitCode = 1;
    return;
  }

  if (opts.help) {
    console.log(formatHelp());
    return;
  }

  if (opts.mode === 'status') {
    console.log(formatStatus(getCatalog(), loadProgress()));
    return;
  }

  if (opts.mode === 'dry-run') {
    console.log(formatDryRun(getCatalog(), loadProgress()));
    return;
  }

  if (!opts.token) {
    console.error('Usage: node daily-uploader.js <gumroad_access_token>');
    console.error('       node daily-uploader.js --status | --dry-run | --help');
    process.exitCode = 1;
    return;
  }

  await runUpload(getCatalog(), loadProgress(), opts.token);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}

module.exports = {
  DAILY_LIMIT,
  PRODUCT_PRICE,
  parseArgs,
  loadProgress,
  saveProgress,
  getCatalog,
  summarize,
  formatStatus,
  formatDryRun,
  formatHelp,
  uploadProduct,
  runUpload,
  main
};
