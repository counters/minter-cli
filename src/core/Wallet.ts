import {
  walletFromPrivateKey,
  walletFromMnemonic,
  Wallet as MinterWallet,
} from 'minterjs-wallet';
import WalletType from '../services/config/minter/WalletType';

export class Wallet {
  private readonly wallet: MinterWallet;
  private privateKey: string | null = null;
  private address: string | null = null;

  constructor(
    private readonly secrets:
      { seed_phrase?: string; private_key?: string } | WalletType,
  ) {
    if (secrets.private_key) {
      // Accept both plain and 0x-prefixed hex keys.
      const privateKey = secrets.private_key.trim().replace(/^0x/i, '');
      if (!/^[0-9a-f]{64}$/i.test(privateKey)) {
        throw new Error('Invalid private key: expected 64 hex characters');
      }
      this.wallet = walletFromPrivateKey(Buffer.from(privateKey, 'hex'));
      this.privateKey = privateKey;
    } else if (secrets.seed_phrase) {
      this.wallet = walletFromMnemonic(secrets.seed_phrase);
    } else {
      throw new Error(
        'Wallet is not configured: set wallet.seed_phrase or wallet.private_key in config.yml',
      );
    }
  }

  getPrivateKey(): string {
    if (!this.privateKey) {
      this.privateKey = this.wallet.getPrivateKeyString().slice(2);
    }
    return this.privateKey;
  }

  getAddressString(): string {
    if (!this.address) {
      this.address = this.wallet.getAddressString();
    }
    return this.address;
  }
}
