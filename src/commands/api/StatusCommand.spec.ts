import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { Socket } from 'net';
import { StatusCommand } from './StatusCommand';
import { ContentExporter } from '../../services/ContentExporter';

// Node status payload, shaped like the API v2 /status response.
// public_key and node_id are fake placeholders, not values of a real node.
const TEST_STATUS = {
  version: '3.4.1',
  network: 'minter-mainnet-5',
  latest_block_height: '41235313',
  latest_block_time: '2026-12-10T23:46:33.297692541Z',
  catching_up: false,
  public_key: 'Mpb0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b',
  node_id: 'b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0',
  moniker: 'test-node',
};

describe('StatusCommand (api status)', () => {
  // Test http method: a local server on a free port, the config points to it.
  let server: Server;
  let testUrlapi: string;
  let requests: string[];
  let tempDir: string;
  const sockets = new Set<Socket>();

  let command: StatusCommand;
  let printSpy: jest.SpiedFunction<ContentExporter['print']>;
  let logSpy: jest.SpyInstance;

  beforeAll(async () => {
    server = createServer((req: IncomingMessage, res: ServerResponse) => {
      requests.push(req.url ?? '');

      if (req.url?.includes('/error')) {
        json(res, 500, { error: 'test error response' });
        return;
      }

      if (req.url?.includes('/slow')) {
        // Delay the answer so the configured timeout is exceeded.
        const timer = setTimeout(() => json(res, 200, TEST_STATUS), 500);
        res.socket?.on('close', () => clearTimeout(timer));
        return;
      }

      json(res, 200, TEST_STATUS);
    });

    server.on('connection', (socket) => {
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    });

    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );

    const address = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('Test http server did not report a port');
    }
    testUrlapi = `http://127.0.0.1:${address.port}/v2`;
    tempDir = mkdtempSync(join(tmpdir(), 'minter-cli-status-'));
  });

  afterAll(async () => {
    for (const socket of sockets) {
      socket.destroy();
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(tempDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    requests = [];

    const exporter = new ContentExporter();
    printSpy = jest
      .spyOn(exporter, 'print')
      .mockImplementation(() => undefined);
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    command = new StatusCommand(exporter);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function json(res: ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  }

  // Config file for the test http method: the test host and port.
  function writeConfig(
    overrides: { urlapi?: string; timeout?: number } = {},
  ): string {
    const configPath = join(tempDir, 'config.yml');
    const yaml = [
      'minter:',
      `  urlapi: '${overrides.urlapi ?? testUrlapi}'`,
      `  timeout: ${overrides.timeout ?? 5}`,
      'wallet:',
      '  chain_id: 1',
      '',
    ].join('\n');
    writeFileSync(configPath, yaml);
    return configPath;
  }

  async function runStatus(configPath: string): Promise<void> {
    await command.run([], {
      config: configPath,
      patches: false,
      pretty: true,
    });
  }

  it('prints the node status converted from the test http method', async () => {
    await runStatus(writeConfig());

    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(printSpy.mock.calls[0][0] as Record<string, unknown>).toMatchObject({
      version: '3.4.1',
      network: 'minter-mainnet-5',
      latestBlockHeight: 41235313,
      latestBlockTime: '2026-12-10T23:46:33.297692541Z',
      catchingUp: false,
      publicKey: TEST_STATUS.public_key,
      nodeId: TEST_STATUS.node_id,
      moniker: 'test-node',
    });
    expect(requests).toEqual(['/v2/status']);
  });

  it('works when urlapi has a trailing slash', async () => {
    await runStatus(writeConfig({ urlapi: `${testUrlapi}/` }));

    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(printSpy.mock.calls[0][0] as Record<string, unknown>).toMatchObject({
      network: 'minter-mainnet-5',
      latestBlockHeight: 41235313,
    });
    expect(requests[0]).toContain('/status');
  });

  it('logs the error and prints nothing on a non-2xx response', async () => {
    await runStatus(writeConfig({ urlapi: `${testUrlapi}/error` }));

    expect(printSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledTimes(1);
  });

  it('logs the error and prints nothing when the configured timeout is exceeded', async () => {
    await runStatus(
      writeConfig({ urlapi: `${testUrlapi}/slow`, timeout: 0.05 }),
    );

    expect(printSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledTimes(1);
  });
});

// The same test against the real api endpoint, loaded from the current config.
// Runs only with the key: MINTER_REAL_API=1 npm test
const realApiTest = process.env.MINTER_REAL_API ? it : it.skip;

describe('StatusCommand against the real api endpoint (key: MINTER_REAL_API)', () => {
  realApiTest(
    'prints the node status from the endpoint of the current config',
    async () => {
      const exporter = new ContentExporter();
      const printSpy = jest
        .spyOn(exporter, 'print')
        .mockImplementation(() => undefined);
      const command = new StatusCommand(exporter);

      // The current config is used as is, nothing is substituted here.
      await command.run([], {
        config: 'config.yml',
        patches: false,
        pretty: true,
      });

      expect(printSpy).toHaveBeenCalledTimes(1);

      // Node status shape: the values come from the live node, so only the shape is checked.
      const result = printSpy.mock.calls[0][0] as Record<string, unknown>;
      expect(typeof result.network).toBe('string');
      expect(typeof result.latestBlockHeight).toBe('number');
      expect(result.publicKey).toMatch(/^M[pa]/);
      expect(result.catchingUp).toBe(false);
    },
    30_000,
  );
});
