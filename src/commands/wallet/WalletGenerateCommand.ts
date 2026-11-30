import { CommandRunner, SubCommand } from 'nest-commander';
import { generateWallet, Wallet } from 'minterjs-wallet';

@SubCommand({
  name: 'generate',
  description: 'Generates wallet from a random BIP39 mnemonic phrase',
})
export class WalletGenerateCommand extends CommandRunner {
  async run(
    _passedParams: string[],
    _options?: Record<string, any>,
  ): Promise<void> {
    const wallet: Wallet = generateWallet();
    console.log(wallet.getAddressString());
    console.log(wallet.getMnemonic());
    console.log(wallet.getPrivateKeyString());
    return Promise.resolve(undefined);
  }
}
