import { CommandRunner, Option, SubCommand } from 'nest-commander';
import { resolveConfigPath } from '../../services/config/ConfigPathResolver';
import { ConfigMinterService } from '../../services/config/minter/config-minter.service';
import {
  renderConfigPath,
  renderMinter,
  renderWallet,
} from '../../services/config/ConfigView';

@SubCommand({
  name: 'all',
  description: 'Show the effective config including default values',
})
export class ConfigAllCommand extends CommandRunner {
  async run(
    _passedParams: string[],
    options: { config: string },
  ): Promise<void> {
    try {
      const configPath = await resolveConfigPath(options.config);
      const config = new ConfigMinterService(configPath);

      const output = [
        renderConfigPath(configPath),
        '',
        renderMinter(config.minter()),
        '',
        renderWallet(config.wallet()),
        '',
      ].join('\n');

      process.stdout.write(output);
    } catch (error) {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    }
  }

  @Option({
    flags: '-c, --config [string]',
    description: 'path to config file',
    defaultValue: 'config.yml',
  })
  parseConfig(val: string): string {
    return val;
  }
}
