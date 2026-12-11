import { Wallet } from '../../core/Wallet';
import MinterType from './minter/MinterType';
import WalletType from './minter/WalletType';

const NOT_SET = 'not set';
const CONFIGURED = 'set';

function redactSecrets(message: string, wallet: WalletType): string {
  let out = message;
  if (wallet.seed_phrase) {
    out = out.split(wallet.seed_phrase).join('***');
  }
  if (wallet.private_key) {
    out = out.split(wallet.private_key).join('***');
  }
  return out;
}

function headerValue(headers: Record<string, string> | null): string {
  if (!headers || Object.keys(headers).length === 0) {
    return NOT_SET;
  }
  // Header values may carry tokens, show only the header names.
  const masked = Object.fromEntries(
    Object.keys(headers).map((key) => [key, '***']),
  );
  return JSON.stringify(masked);
}

function walletAddress(wallet: WalletType): string {
  if (!wallet.seed_phrase && !wallet.private_key) {
    return 'not configured';
  }

  try {
    return new Wallet(wallet).getAddressString();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return `error: ${redactSecrets(message, wallet)}`;
  }
}

export function renderMinter(minter: MinterType): string {
  const lines = [
    'Minter',
    `Url Api: ${minter.urlapi}`,
    `timeout: ${minter.timeout}`,
    `http_headers: ${headerValue(minter.http_headers)}`,
    `grpc: ${minter.grpc}`,
  ];

  if (minter.grpc) {
    lines.push(
      `grpc_hostname: ${minter.grpc_hostname}`,
      `grpc_port: ${minter.grpc_port}`,
      `grpc_deadline: ${minter.grpc_deadline}`,
    );
  }

  return lines.join('\n');
}

export function renderWallet(wallet: WalletType): string {
  return [
    'Wallet',
    `chain_id: ${wallet.chain_id}`,
    `seed_phrase: ${wallet.seed_phrase ? CONFIGURED : NOT_SET}`,
    `private_key: ${wallet.private_key ? CONFIGURED : NOT_SET}`,
    `Address: ${walletAddress(wallet)}`,
  ].join('\n');
}

export function renderConfigPath(configPath: string): string {
  return `Config: ${configPath}`;
}
