import { walletFromMnemonic } from 'minterjs-wallet';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { ConfigMinterService } from './minter/config-minter.service';
import YamlMinter from './minter/YamlMinter';
import WalletType from './minter/WalletType';
import { renderMinter, renderWallet } from './ConfigView';

const MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const PRIVATE_KEY = '11'.repeat(32);
const PRIVATE_KEY_ADDRESS = 'Mx19e7e376e7c213b7e7e7e46cc70a5dd086daff2a';

function wallet(overrides: Partial<WalletType> = {}): WalletType {
  return {
    seed_phrase: null,
    private_key: null,
    chain_id: 2,
    ...overrides,
  };
}

describe('renderMinter', () => {
  it('renders default values and hides grpc details when grpc is off', () => {
    const output = renderMinter(YamlMinter({}));

    expect(output).toContain('Minter');
    expect(output).toContain('Url Api: http://127.0.0.1:8843/v2');
    expect(output).toContain('timeout: 60');
    expect(output).toContain('http_headers: not set');
    expect(output).toContain('grpc: false');
    expect(output).not.toContain('grpc_hostname');
    expect(output).not.toContain('grpc_port');
    expect(output).not.toContain('grpc_deadline');
  });

  it('renders grpc details when grpc is on', () => {
    const output = renderMinter(YamlMinter({ grpc: true }));

    expect(output).toContain('grpc: true');
    expect(output).toContain('grpc_hostname: 127.0.0.1');
    expect(output).toContain('grpc_port: 8842');
    expect(output).toContain('grpc_deadline: 30000');
  });

  it('masks http header values and shows only the names', () => {
    const output = renderMinter(
      YamlMinter({ http_headers: { Authorization: 'Bearer secret-token' } }),
    );

    expect(output).toContain('http_headers: {"Authorization":"***"}');
    expect(output).not.toContain('secret-token');
  });
});

describe('renderWallet', () => {
  let tempRoot: string;

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'minter-cli-view-'));
  });

  afterEach(() => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  it('shows a file based secret as set and never prints the file content', () => {
    const filePath = join(tempRoot, 'seed.txt');
    writeFileSync(filePath, `${MNEMONIC}\n`);

    // The config resolves the file:// reference, the view still shows only the flag.
    const config = new ConfigMinterService('config.yml', {
      wallet: { chain_id: 2, seed_phrase: `file://${filePath}` },
    });

    const output = renderWallet(config.wallet());

    expect(output).toContain('seed_phrase: set');
    expect(output).not.toContain(MNEMONIC);
    expect(output).not.toContain('abandon');
    expect(output).toContain(
      `Address: ${walletFromMnemonic(MNEMONIC).getAddressString()}`,
    );
  });

  it('shows derived address and never prints the seed phrase', () => {
    const output = renderWallet(wallet({ seed_phrase: MNEMONIC }));

    expect(output).toContain('seed_phrase: set');
    expect(output).toContain('private_key: not set');
    expect(output).toContain(
      `Address: ${walletFromMnemonic(MNEMONIC).getAddressString()}`,
    );
    expect(output).not.toContain(MNEMONIC);
    expect(output).not.toContain('abandon');
  });

  it('shows the private key address and never prints the key', () => {
    const output = renderWallet(wallet({ private_key: PRIVATE_KEY }));

    expect(output).toContain('seed_phrase: not set');
    expect(output).toContain('private_key: set');
    expect(output).toContain(`Address: ${PRIVATE_KEY_ADDRESS}`);
    expect(output).not.toContain(PRIVATE_KEY);
  });

  it('accepts a 0x-prefixed private key', () => {
    const output = renderWallet(wallet({ private_key: `0x${PRIVATE_KEY}` }));

    expect(output).toContain(`Address: ${PRIVATE_KEY_ADDRESS}`);
    expect(output).not.toContain(PRIVATE_KEY);
  });

  it('handles a wallet without secrets', () => {
    const output = renderWallet(wallet());

    expect(output).toContain('seed_phrase: not set');
    expect(output).toContain('private_key: not set');
    expect(output).toContain('Address: not configured');
  });

  it('reports an invalid mnemonic without leaking it', () => {
    const invalidMnemonic = 'one two ...';
    const output = renderWallet(wallet({ seed_phrase: invalidMnemonic }));

    expect(output).toContain('Address: error: Invalid mnemonic phrase');
    expect(output).not.toContain(invalidMnemonic);
  });
});
