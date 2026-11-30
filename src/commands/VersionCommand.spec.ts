import { VersionCommand } from './VersionCommand';
import { CommandTestFactory } from 'nest-commander-testing';
import { TestingModule } from '@nestjs/testing';

describe('VersionCommand', () => {
  let commandInstance: TestingModule;
  let logSpy: jest.SpyInstance;

  beforeAll(async () => {
    commandInstance = await CommandTestFactory.createTestingCommand({
      imports: [],
      providers: [VersionCommand],
    }).compile();
  });

  beforeEach(() => {
    // Silence command output inside tests
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('prints the CLI version', async () => {
    await CommandTestFactory.run(commandInstance, ['version']);

    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^minter-cli version \d+\.\d+\.\d+/),
    );
  });

  /*    it('should be defined2', async () => {

        command.run([], []).then(result => {
            console.info(result);
            expect(result).toContain("minter-cli version 0.1.1");
        })
            .catch(err => {
                console.error(err);
            })

    });*/
});
