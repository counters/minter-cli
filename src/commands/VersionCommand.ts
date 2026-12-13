import { Command, CommandRunner } from 'nest-commander';

@Command({
  name: 'version',
  description: 'version app',
})
export class VersionCommand extends CommandRunner {
  async run(
    _passedParams: string[],
    _options?: Record<string, any>,
  ): Promise<void> {
    const version = this.getVersion();
    console.log(`minter-cli version ${version}`);
    return Promise.resolve(undefined);
  }

  /*  @Option({
            flags: '--version [boolean]',
            description:
                ' ',
            defaultValue: true,
        })
        parseBoolean(val: string): boolean {
            return JSON.parse(val);
        }*/

  getVersion(): string {
    // Static require lets Bun embed package.json into the compiled executable.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const packageJson = require('../../package.json') as { version: string };
    return packageJson.version;
  }
}
