#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const NPM_REGISTRY = 'https://registry.npmjs.org';
const OIDC_ISSUER = 'https://token.actions.githubusercontent.com';
const SIGSTORE_BUNDLE = 'latest.json.sigstore.json';
const VERSION_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function parseCliArgs() {
  let values;

  try {
    ({ values } = parseArgs({
      options: {
        'npm-metadata': { type: 'string' },
        tarball: { type: 'string' },
        output: { type: 'string', default: 'latest.json' },
        help: { type: 'boolean', short: 'h' },
      },
      allowPositionals: false,
    }));
  } catch (error) {
    fail(error.message);
  }

  if (values.help) {
    console.log(
      [
        'Usage: generate-latest-json.mjs --npm-metadata <path> --tarball <path> [--output <path>]',
        '',
        'Required environment variables:',
        '  GITHUB_EVENT_PATH',
        '  GITHUB_REPOSITORY',
        '  GITHUB_SHA',
        '  GITHUB_RUN_ID',
        '  GITHUB_WORKFLOW_REF',
      ].join('\n'),
    );
    process.exit(0);
  }

  if (!values['npm-metadata']) {
    fail('--npm-metadata is required');
  }

  if (!values.tarball) {
    fail('--tarball is required');
  }

  return {
    npmMetadataPath: values['npm-metadata'],
    tarballPath: values.tarball,
    outputPath: values.output,
  };
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    fail(`${name} is not set`);
  }

  return value;
}

function assertHttpsRegistryUrl(value, field) {
  let url;

  try {
    url = new URL(value);
  } catch {
    fail(`${field} is not a valid URL: ${value}`);
  }

  if (url.protocol !== 'https:' || url.hostname !== 'registry.npmjs.org') {
    fail(`${field} must point to https://registry.npmjs.org, got ${value}`);
  }
}

function parseSha512Integrity(value) {
  if (typeof value !== 'string') {
    return undefined;
  }

  return value.split(/\s+/).find((item) => item.startsWith('sha512-'));
}

async function main() {
  const { npmMetadataPath, tarballPath, outputPath } = parseCliArgs();

  const pkg = await readJson(resolve('package.json'));

  if (typeof pkg.name !== 'string' || pkg.name.length === 0) {
    fail('package.json is missing a valid name');
  }

  if (typeof pkg.version !== 'string' || !VERSION_RE.test(pkg.version)) {
    fail(`package.json has an invalid version: ${String(pkg.version)}`);
  }

  const event = await readJson(requireEnv('GITHUB_EVENT_PATH'));
  const release = event.release;

  if (!release || typeof release !== 'object') {
    fail('release event payload is missing release data');
  }

  const tag = release.tag_name;

  if (typeof tag !== 'string' || tag.length === 0) {
    fail('release.tag_name is missing');
  }

  const expectedTag = `v${pkg.version}`;

  if (tag !== expectedTag) {
    fail(`release tag ${tag} does not match package version ${expectedTag}`);
  }

  const publishedAt = release.published_at ?? release.created_at;

  if (
    typeof publishedAt !== 'string' ||
    Number.isNaN(Date.parse(publishedAt))
  ) {
    fail('release.published_at is missing or invalid');
  }

  const metadata = await readJson(npmMetadataPath);

  if (metadata.name !== pkg.name) {
    fail(
      `npm metadata name ${String(metadata.name)} does not match ${pkg.name}`,
    );
  }

  if (metadata.version !== pkg.version) {
    fail(
      `npm metadata version ${String(metadata.version)} does not match ${pkg.version}`,
    );
  }

  const tarballUrl = metadata.dist?.tarball;
  const declaredIntegrity = parseSha512Integrity(metadata.dist?.integrity);

  if (typeof tarballUrl !== 'string') {
    fail('npm metadata is missing dist.tarball');
  }

  if (!declaredIntegrity) {
    fail('npm metadata is missing a sha512 dist.integrity');
  }

  assertHttpsRegistryUrl(tarballUrl, 'dist.tarball');

  const provenance =
    metadata.dist.attestations?.url ??
    `${NPM_REGISTRY}/-/npm/v1/attestations/${encodeURIComponent(pkg.name)}@${encodeURIComponent(pkg.version)}`;

  assertHttpsRegistryUrl(provenance, 'dist.attestations.url');

  const tarball = await readFile(tarballPath);
  const sha256 = createHash('sha256').update(tarball).digest('hex');
  const sha512 = `sha512-${createHash('sha512').update(tarball).digest('base64')}`;
  const sha1 = createHash('sha1').update(tarball).digest('hex');

  if (sha512 !== declaredIntegrity) {
    fail(
      'downloaded tarball does not match dist.integrity from the npm registry',
    );
  }

  if (metadata.dist.shasum && metadata.dist.shasum !== sha1) {
    fail('downloaded tarball does not match dist.shasum from the npm registry');
  }

  const repository = requireEnv('GITHUB_REPOSITORY');
  const serverUrl = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const repositoryUrl = `${serverUrl}/${repository}`;
  const workflowRef = requireEnv('GITHUB_WORKFLOW_REF');
  const commit = requireEnv('GITHUB_SHA');
  const runId = requireEnv('GITHUB_RUN_ID');
  const notes =
    typeof release.body === 'string'
      ? release.body.replace(/\r\n?/g, '\n')
      : '';
  const prerelease = release.prerelease === true;
  const releaseUrl =
    typeof release.html_url === 'string'
      ? release.html_url
      : `${repositoryUrl}/releases/tag/${encodeURIComponent(tag)}`;

  const manifest = {
    schemaVersion: 1,
    name: pkg.name,
    version: pkg.version,
    tag,
    channel: prerelease ? 'prerelease' : 'stable',
    prerelease,
    publishedAt,
    releaseUrl,
    notes,
    npm: {
      name: pkg.name,
      version: pkg.version,
      tarball: tarballUrl,
      size: tarball.length,
      sha256,
      integrity: declaredIntegrity,
      provenance,
      engines: pkg.engines ?? {},
    },
    source: {
      repository: repositoryUrl,
      commit,
      workflowRun: `${repositoryUrl}/actions/runs/${runId}`,
    },
    signature: {
      type: 'sigstore',
      bundle: SIGSTORE_BUNDLE,
      url: `${repositoryUrl}/releases/download/${encodeURIComponent(tag)}/${SIGSTORE_BUNDLE}`,
      certificateIdentity: `https://github.com/${workflowRef}`,
      oidcIssuer: OIDC_ISSUER,
    },
  };

  await writeFile(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  console.log(
    `Wrote ${outputPath}: ${pkg.name}@${pkg.version}, tarball sha256 ${sha256}`,
  );
}

await main();
