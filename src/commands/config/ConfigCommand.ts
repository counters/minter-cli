import { Command, CommandRunner } from 'nest-commander';
import { ConfigInitCommand } from './ConfigInitCommand';

@Command({
  name: 'config',
  subCommands: [ConfigInitCommand],
  description: 'Config utilities',
})
export class ConfigCommand extends CommandRunner {
  run(): Promise<void> {
    this.command.help();
  }
}
