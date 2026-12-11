import MaybeFile from '../../../utils/MaybeFile';
import { toError } from '../../../utils/toError';
import WalletType from './WalletType';

const maybeFile = new MaybeFile();

// A secret is either the text itself or a file:// reference to a file holding that text.
function resolveSecret(value: unknown, name: string): string | null {
  if (typeof value !== 'string' || value === '') {
    return null;
  }

  try {
    return maybeFile.text(value);
  } catch (error) {
    throw new Error(`Cannot read ${name} file: ${toError(error).message}`, {
      cause: error,
    });
  }
}

function YamlWallet(obj: Record<string, unknown>): WalletType {
  // Validate the raw values first, so a config with both secrets fails
  // before an unreadable file reference is reported.
  if (obj.private_key && obj.seed_phrase) {
    throw new Error(
      'Set either wallet.private_key or wallet.seed_phrase, not both',
    );
  }

  return {
    seed_phrase: resolveSecret(obj.seed_phrase, 'wallet.seed_phrase'),
    private_key: resolveSecret(obj.private_key, 'wallet.private_key'),
    chain_id: (obj.chain_id as number | undefined) || 2,
  };
}
export default YamlWallet;
