import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const SCRIPT = fileURLToPath(
  new URL('./generate-latest-json.mjs', import.meta.url),
);
const REPO_ROOT = dirname(dirname(dirname(SCRIPT)));
const PACKAGE = JSON.parse(
  await readFile(join(REPO_ROOT, 'package.json'), 'utf8'),
);

const TARBALL = Buffer.from('fake tarball for latest.json tests\n');
const SHA256 = createHash('sha256').update(TARBALL).digest('hex');
const SHA512 = `sha512-${createHash('sha512').update(TARBALL).digest('base64')}`;
const SHA1 = createHash('sha1').update(TARBALL).digest('hex');
const TAG = `v${PACKAGE.version}`;

async function createFixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'latest-json-'));
  t.after(() => rm(dir, { recursive: true, force: true }));

  const fixture = {
    tarballPath: join(dir, 'minter-cli.tgz'),
    metadataPath: join(dir, 'npm.json'),
    eventPath: join(dir, 'event.json'),
    outputPath: join(dir, 'latest.json'),
  };

  await writeFile(fixture.tarballPath, TARBALL);
  await writeFile(
    fixture.metadataPath,
    JSON.stringify({
      name: PACKAGE.name,
      version: PACKAGE.version,
      dist: {
        tarball: `https://registry.npmjs.org/${PACKAGE.name}/-/${PACKAGE.name}-${PACKAGE.version}.tgz`,
        integrity: SHA512,
        shasum: SHA1,
        attestations: {
          url: `https://registry.npmjs.org/-/npm/v1/attestations/${PACKAGE.name}@${PACKAGE.version}`,
        },
      },
    }),
  );
  await writeFile(
    fixture.eventPath,
    JSON.stringify({
      release: {
        tag_name: TAG,
        html_url: `https://github.com/counters/minter-cli/releases/tag/${TAG}`,
        published_at: '2026-12-11T07:41:24Z',
        prerelease: false,
        body: '## Notes\r\n\r\n"Quoted" & <tag>\r\n',
      },
    }),
  );

  return fixture;
}

function envFor(fixture, overrides = {}) {
  return {
    ...process.env,
    GITHUB_EVENT_PATH: fixture.eventPath,
    GITHUB_REPOSITORY: 'counters/minter-cli',
    GITHUB_SERVER_URL: 'https://github.com',
    GITHUB_SHA: 'c854f3b774f67ac603c2ad19c34c2f72b8d0ec8c',
    GITHUB_RUN_ID: '123456789',
    GITHUB_WORKFLOW_REF: `counters/minter-cli/.github/workflows/npm-publish.yml@refs/tags/${TAG}`,
    ...overrides,
  };
}

function runGenerator(fixture, env = envFor(fixture)) {
  return execFileAsync(
    process.execPath,
    [
      SCRIPT,
      '--npm-metadata',
      fixture.metadataPath,
      '--tarball',
      fixture.tarballPath,
      '--output',
      fixture.outputPath,
    ],
    { cwd: REPO_ROOT, env },
  );
}

test('generates latest.json for an npm release', async (t) => {
  const fixture = await createFixture(t);
  await runGenerator(fixture);

  const manifest = JSON.parse(await readFile(fixture.outputPath, 'utf8'));

  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.name, PACKAGE.name);
  assert.equal(manifest.version, PACKAGE.version);
  assert.equal(manifest.tag, TAG);
  assert.equal(manifest.channel, 'stable');
  assert.equal(manifest.prerelease, false);
  assert.equal(manifest.publishedAt, '2026-12-11T07:41:24Z');
  assert.equal(
    manifest.releaseUrl,
    `https://github.com/counters/minter-cli/releases/tag/${TAG}`,
  );
  assert.equal(manifest.notes, '## Notes\n\n"Quoted" & <tag>\n');
  assert.equal(manifest.npm.name, PACKAGE.name);
  assert.equal(manifest.npm.version, PACKAGE.version);
  assert.equal(manifest.npm.size, TARBALL.length);
  assert.equal(manifest.npm.sha256, SHA256);
  assert.equal(manifest.npm.integrity, SHA512);
  assert.equal(
    manifest.npm.provenance,
    `https://registry.npmjs.org/-/npm/v1/attestations/${PACKAGE.name}@${PACKAGE.version}`,
  );
  assert.deepEqual(manifest.npm.engines, PACKAGE.engines ?? {});
  assert.equal(
    manifest.source.repository,
    'https://github.com/counters/minter-cli',
  );
  assert.equal(
    manifest.source.commit,
    'c854f3b774f67ac603c2ad19c34c2f72b8d0ec8c',
  );
  assert.equal(
    manifest.source.workflowRun,
    'https://github.com/counters/minter-cli/actions/runs/123456789',
  );
  assert.equal(manifest.signature.type, 'sigstore');
  assert.equal(manifest.signature.bundle, 'latest.json.sigstore.json');
  assert.equal(
    manifest.signature.url,
    `https://github.com/counters/minter-cli/releases/download/${TAG}/latest.json.sigstore.json`,
  );
  assert.equal(
    manifest.signature.certificateIdentity,
    `https://github.com/counters/minter-cli/.github/workflows/npm-publish.yml@refs/tags/${TAG}`,
  );
  assert.equal(
    manifest.signature.oidcIssuer,
    'https://token.actions.githubusercontent.com',
  );
});

test('rejects a tag that does not match the package version', async (t) => {
  const fixture = await createFixture(t);
  const event = JSON.parse(await readFile(fixture.eventPath, 'utf8'));
  event.release.tag_name = 'v9.9.9';
  await writeFile(fixture.eventPath, JSON.stringify(event));

  await assert.rejects(runGenerator(fixture), (error) => {
    assert.equal(error.code, 1);
    assert.match(error.stderr, /does not match package version/);
    return true;
  });
});

test('rejects a tarball with a mismatched integrity', async (t) => {
  const fixture = await createFixture(t);
  const metadata = JSON.parse(await readFile(fixture.metadataPath, 'utf8'));
  metadata.dist.integrity = `sha512-${Buffer.alloc(64).toString('base64')}`;
  await writeFile(fixture.metadataPath, JSON.stringify(metadata));

  await assert.rejects(runGenerator(fixture), (error) => {
    assert.equal(error.code, 1);
    assert.match(error.stderr, /does not match dist\.integrity/);
    return true;
  });
});
