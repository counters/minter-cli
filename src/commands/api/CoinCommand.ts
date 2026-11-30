import { Option, CommandRunner, SubCommand } from 'nest-commander';
import { MinterApiService } from '../../services/minter-api/minter-api.service';
import { ContentExporter } from '../../services/ContentExporter';
import { resolveConfigPath } from '../../services/config/ConfigPathResolver';

@SubCommand({
  name: 'coin',
  arguments: '<symbol>',
  argsDescription: { symbol: 'Coin symbol, e.g. BIP' },
  description: 'CoinInfo returns information about a coin by its symbol',
})
export class CoinCommand extends CommandRunner {
  private skipPip2Bip = false;

  constructor(private contentExporter: ContentExporter) {
    super();
  }

  async run(
    inputs: string[],
    options: {
      height?: number;
      config: string;
      patch?: string;
      patches: boolean;
      pretty: boolean;
    },
  ): Promise<void> {
    const symbol = inputs[0];
    const configPath = await resolveConfigPath(options.config);
    const minterApi = new MinterApiService(configPath);

    minterApi
      .api()
      .getCoinInfoGrpc(symbol, options.height)
      .then((result) => {
        this.contentExporter.print(result, this.skipPip2Bip, options);
      })
      .catch(console.log);
    return Promise.resolve(undefined);
  }

  @Option({
    flags: '--height [number]',
    name: 'Height',
    description:
      'Blockchain state height for the current request. Optional, if the node supports it',
  })
  parseNumber(val: string): number {
    return Number(val);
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
