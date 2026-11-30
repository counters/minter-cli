import { Option, CommandRunner, SubCommand } from 'nest-commander';
import { MinterApiService } from '../../services/minter-api/minter-api.service';
import { ContentExporter } from '../../services/ContentExporter';
import { resolveConfigPath } from '../../services/config/ConfigPathResolver';

// Values of CandidatesRequest_CandidateStatus from minter-typescript-sdk,
// the enum itself is not re-exported from the package root.
const CANDIDATE_STATUS: Record<string, number> = {
  all: 0,
  off: 1,
  on: 2,
  validator: 3,
};

@SubCommand({
  name: 'candidates',
  description: 'Candidates returns a list of candidates',
})
export class CandidatesCommand extends CommandRunner {
  private skipPip2Bip = false;

  constructor(private contentExporter: ContentExporter) {
    super();
  }

  async run(
    inputs: string[],
    options: {
      include_stakes: boolean;
      not_show_stakes: boolean;
      candidate_status?: string;
      height?: number;
      config: string;
      patch?: string;
      patches: boolean;
      pretty: boolean;
    },
  ): Promise<void> {
    const configPath = await resolveConfigPath(options.config);
    const minterApi = new MinterApiService(configPath);
    const candidateStatus = options.candidate_status
      ? (CANDIDATE_STATUS[options.candidate_status] ?? null)
      : null;

    minterApi
      .api()
      .getCandidatesGrpc(
        options.include_stakes,
        options.not_show_stakes,
        candidateStatus,
        options.height,
      )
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
      'Blockchain state height for the current request. Optional, the last default state of the node is used',
  })
  parseNumber(val: string): number {
    return Number(val);
  }

  @Option({
    flags: '--include_stakes [boolean]',
    description: 'Include a list of stakes',
    defaultValue: false,
  })
  parseIncludeStakes(val: string): boolean {
    return JSON.parse(val) as boolean;
  }

  @Option({
    flags: '--not_show_stakes [boolean]',
    description:
      'Do not display a list of steaks. Note: used_slots, uniq_users, min_stake will be filled',
    defaultValue: true,
  })
  parseNotShowStakes(val: string): boolean {
    return JSON.parse(val) as boolean;
  }

  @Option({
    flags: '--candidate_status [string]',
    description: 'Candidate status: all, off, on, validator',
  })
  parseCandidateStatus(val: string): string {
    return val;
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
