import { Command, CommandRunner } from 'nest-commander';
import { ConfigAllCommand } from './ConfigAllCommand';
import { ConfigInitCommand } from './ConfigInitCommand';
import { ConfigWalletCommand } from './ConfigWalletCommand';

@Command({
  name: 'config',
  subCommands: [ConfigInitCommand, ConfigAllCommand, ConfigWalletCommand],
  description: 'Config utilities',
})
export class ConfigCommand extends CommandRunner {
  run(): Promise<void> {
    this.command.help();
  }
}
