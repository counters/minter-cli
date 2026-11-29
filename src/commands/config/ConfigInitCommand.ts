import { CommandRunner, SubCommand } from 'nest-commander';
import { ensureUserConfig } from '../../services/config/ConfigPathResolver';

@SubCommand({
  name: 'init',
  description: 'Create the user config file if it does not exist',
})
export class ConfigInitCommand extends CommandRunner {
  async run(): Promise<void> {
    try {
      const result = await ensureUserConfig();
      if (result.created) {
        console.log(`Created config: ${result.path}`);
        console.log(
          'Replace wallet.seed_phrase with your own to use wallet commands.',
        );
      } else {
        console.log(`Config already exists: ${result.path}`);
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  }
}
