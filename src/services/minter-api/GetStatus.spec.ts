import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { readFileSync } from 'fs';
import { Socket } from 'net';
import { ConfigConst } from '../config/ConfigConst';
import { ConfigMinterService } from '../config/minter/config-minter.service';
import {
  extractMinterUrl,
  resolveConfigPath,
} from '../config/ConfigPathResolver';
import MinterType from '../config/minter/MinterType';
import { getStatus } from './GetStatus';

// Node status payload, shaped like the API v2 /status response.
// public_key and node_id are fake placeholders, not values of a real node.
const TEST_STATUS = {
  version: '3.4.1',
  network: 'minter-mainnet-5',
  latest_block_height: '41235313',
  latest_block_time: '2026-12-10T23:46:33.297692541Z',
  catching_up: false,
  public_key:
    'Mpb0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0',
  node_id: 'b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0b0',
  moniker: 'test-node',
};

describe('getStatus', () => {
  // Test http method: a local server on a free port, the config points to it.
  let server: Server;
  let testUrlapi: string;
  let requests: string[];
  const sockets = new Set<Socket>();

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
  });

  afterAll(async () => {
    for (const socket of sockets) {
      socket.destroy();
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    requests = [];
  });

  function json(res: ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  }

  // Config for the test http method: current defaults with the test host and port.
  function testConfig(
    overrides: { urlapi?: string; timeout?: number } = {},
  ): MinterType {
    return new ConfigMinterService(ConfigConst.DEFAULT_CONFIG_FILE, {
      minter: {
        urlapi: overrides.urlapi ?? testUrlapi,
        timeout: overrides.timeout ?? 5,
      },
    }).minter();
  }

  it('returns the status json from the test http method', async () => {
    const result = await getStatus(testConfig());

    expect(result).toEqual(TEST_STATUS);
    expect(requests).toEqual(['/v2/status']);
  });

  it('builds /status from urlapi and trims its trailing slash', async () => {
    const result = await getStatus(testConfig({ urlapi: `${testUrlapi}/` }));

    expect(result).toEqual(TEST_STATUS);
    expect(requests).toEqual(['/v2/status']);
  });

  it('throws when the http method returns a non-2xx response', async () => {
    await expect(
      getStatus(testConfig({ urlapi: `${testUrlapi}/error` })),
    ).rejects.toThrow('Status request failed: 500 Internal Server Error');
  });

  it('aborts the request when the configured timeout is exceeded', async () => {
    await expect(
      getStatus(testConfig({ urlapi: `${testUrlapi}/slow`, timeout: 0.05 })),
    ).rejects.toThrow(/timeout|abort/i);
  });
});

// The same test against the real api endpoint, loaded from the current config.
// Runs only with the key: MINTER_REAL_API=1 npm test
const realApiTest = process.env.MINTER_REAL_API ? it : it.skip;

describe('getStatus against the real api endpoint (key: MINTER_REAL_API)', () => {
  realApiTest(
    'returns the node status from the endpoint of the current config',
    async () => {
      // The current config is used as is, nothing is substituted here.
      const configPath = await resolveConfigPath(
        ConfigConst.DEFAULT_CONFIG_FILE,
      );
      const config = new ConfigMinterService(configPath).minter();

      expect(config.urlapi).toBe(
        extractMinterUrl(readFileSync(configPath, 'utf8')),
      );

      const result: Record<string, unknown> = await getStatus(config);

      // Node status shape: the values come from the live node, so only the shape is checked.
      expect(typeof result.network).toBe('string');
      expect(typeof result.latest_block_height).toBe('string');
      expect(result.public_key).toMatch(/^M[pa]/);
      expect(result.catching_up).toBe(false);
    },
    30_000,
  );
});
