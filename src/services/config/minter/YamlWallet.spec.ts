import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import YamlWallet from './YamlWallet';

describe('YamlWallet', () => {
  let tempRoot: string;

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'minter-cli-secrets-'));
  });

  afterEach(() => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  function secretFile(name: string, content: string): string {
    const filePath = join(tempRoot, name);
    writeFileSync(filePath, content);
    return filePath;
  }

  it('keeps an inline value as is', () => {
    expect(YamlWallet({ seed_phrase: 'one two three' })).toEqual({
      seed_phrase: 'one two three',
      private_key: null,
      chain_id: 2,
    });
  });

  it('reads a file:// seed phrase as trimmed text', () => {
    const filePath = secretFile('seed.txt', 'claim giant work help\n');

    expect(YamlWallet({ seed_phrase: `file://${filePath}` })).toEqual({
      seed_phrase: 'claim giant work help',
      private_key: null,
      chain_id: 2,
    });
  });

  it('reads a file:// private key as trimmed text', () => {
    const filePath = secretFile('private.key', '11'.repeat(32) + '\n');

    expect(
      YamlWallet({ private_key: `file://${filePath}`, chain_id: 1 }),
    ).toEqual({
      seed_phrase: null,
      private_key: '11'.repeat(32),
      chain_id: 1,
    });
  });

  it('treats an empty value as not set', () => {
    expect(YamlWallet({ seed_phrase: '', private_key: '' })).toEqual({
      seed_phrase: null,
      private_key: null,
      chain_id: 2,
    });
  });

  it('reports an unreadable file reference', () => {
    const missing = join(tempRoot, 'missing.txt');

    // The message keeps the field name and the code; the path is not a secret.
    expect(() => YamlWallet({ private_key: `file://${missing}` })).toThrow(
      /Cannot read wallet\.private_key file:.*ENOENT/,
    );
  });

  it('rejects both secrets before reading the files', () => {
    expect(() =>
      YamlWallet({
        seed_phrase: 'one two three',
        private_key: 'file:///does/not/exist',
      }),
    ).toThrow('Set either wallet.private_key or wallet.seed_phrase, not both');
  });
});
