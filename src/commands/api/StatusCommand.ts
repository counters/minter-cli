import { Option, CommandRunner, SubCommand } from 'nest-commander';
import { MinterApiService } from '../../services/minter-api/minter-api.service';
import { ContentExporter } from '../../services/ContentExporter';
import { resolveConfigPath } from '../../services/config/ConfigPathResolver';

@SubCommand({
  name: 'status',
  description: 'Status returns node status including pubkey, latest block',
})
export class StatusCommand extends CommandRunner {
  private skipPip2Bip = false;

  constructor(private contentExporter: ContentExporter) {
    super();
  }

  async run(
    inputs: string[],
    options: {
      config: string;
      patch?: string;
      patches: boolean;
      pretty: boolean;
    },
  ): Promise<void> {
    const configPath = await resolveConfigPath(options.config);
    const minterApi = new MinterApiService(configPath);

    try {
      const result = await minterApi.status();
      this.contentExporter.print(result, this.skipPip2Bip, options);
    } catch (error) {
      console.log(error);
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

  @Option({
    flags: '-p, --patch [string]',
    description: 'path JMESPath format',
  })
  parsePatch(val: string): string {
    return val;
  }

  @Option({
    flags: '-pl, --patches [boolean]',
    description: 'list of patches',
  })
  parsePatches(val: string): boolean {
    return JSON.parse(val) as boolean;
  }

  @Option({
    flags: '--pretty [boolean]',
    description: 'Pretty',
    defaultValue: true,
  })
  parsePretty(val: string): boolean {
    return JSON.parse(val) as boolean;
  }

  @Option({
    flags: '--skip_pip2bip',
    name: 'skip_pip2bip',
    description: 'Skip convert PIP to BIP',
    defaultValue: false,
  })
  parseSkipPip2Bip(val: string): boolean {
    this.skipPip2Bip = true;
    return JSON.parse(val) as boolean;
  }
}
