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
      this.wallet = walletFromPrivateKey(secrets.private_key);
      this.privateKey = secrets.private_key;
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
