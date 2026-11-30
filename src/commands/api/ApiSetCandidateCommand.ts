import { CommandRunner, InquirerService, SubCommand } from 'nest-commander';
import { ContentExporter } from '../../services/ContentExporter';
import { SetCandidateCommand } from '../cmd/SetCandidateCommand';

type SetCandidateOptions = Parameters<SetCandidateCommand['run']>[1];

@SubCommand({
  name: 'set_candidate',
  arguments: '<public_key> <action>',
  argsDescription: {
    public_key: 'Candidate publicKey Mp...',
    action: 'on, off',
  },
  description: 'Deprecated: use `cmd set_candidate`',
})
export class ApiSetCandidateCommand extends SetCandidateCommand {
  constructor(inquirer: InquirerService, contentExporter: ContentExporter) {
    super(inquirer, contentExporter);
  }

  setCommand(command: Parameters<CommandRunner['setCommand']>[0]): this {
    super.setCommand(command);
    // nest-commander does not apply `hidden` to subcommands, so mark it here.
    (command as unknown as { _hidden: boolean })._hidden = true;
    return this;
  }

  async run(
    passedParams: string[],
    options: SetCandidateOptions,
  ): Promise<void> {
    console.warn(
      'Warning: `api set_candidate` is deprecated and will be removed in the next release. Use `cmd set_candidate` instead.',
    );
    return super.run(passedParams, options);
  }
}
