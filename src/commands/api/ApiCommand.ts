import { Command, CommandRunner } from 'nest-commander';
import { CandidateCommand } from './CandidateCommand';
import { CandidatesCommand } from './CandidatesCommand';
import { CoinCommand } from './CoinCommand';
import { AddressCommand } from './AddressCommand';
import { StatusCommand } from './StatusCommand';
import { WalletSetCandidateCommand } from '../wallet/WalletSetCandidateCommand';

@Command({
  name: 'api',
  subCommands: [
    CandidateCommand,
    CandidatesCommand,
    CoinCommand,
    AddressCommand,
    StatusCommand,
    WalletSetCandidateCommand,
  ],
  description: 'Api v2 for Minter Node',
  // options: { isDefault: true }
})
export class ApiCommand extends CommandRunner {
  run(passedParams: string[], options?: Record<string, any>): Promise<void> {
    this.command.help();
  }
}
