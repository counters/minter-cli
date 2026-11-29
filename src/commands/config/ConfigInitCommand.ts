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
          'Add wallet.seed_phrase or wallet.private_key to use wallet commands.',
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
