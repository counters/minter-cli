import { Command, CommandRunner } from 'nest-commander';
import { SetCandidateCommand } from './SetCandidateCommand';

@Command({
  name: 'cmd',
  subCommands: [SetCandidateCommand],
  description: 'Blockchain transaction commands',
})
export class CmdCommand extends CommandRunner {
  run(_passedParams: string[], _options?: Record<string, any>): Promise<void> {
    this.command.help();
    return Promise.resolve(undefined);
  }
}
