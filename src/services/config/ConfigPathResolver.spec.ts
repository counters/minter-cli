import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { ConfigConst } from './ConfigConst';
import {
  ensureUserConfig,
  extractMinterUrl,
  getUserConfigPath,
  resolveConfigPath,
} from './ConfigPathResolver';
import { ConfigMinterService } from './minter/config-minter.service';

describe('ConfigPathResolver', () => {
  let tempRoot: string;
  let home: string;
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'minter-cli-config-'));
    home = join(tempRoot, 'home');
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    rmSync(tempRoot, { recursive: true, force: true });
  });

  const userConfigPath = () =>
    join(home, '.config', 'minter-cli', 'config.yml');

  describe('getUserConfigPath', () => {
    it('uses XDG_CONFIG_HOME on linux', () => {
      expect(
        getUserConfigPath({
          platform: 'linux',
          env: { XDG_CONFIG_HOME: '/xdg' },
          home: '/home/user',
        }),
      ).toBe('/xdg/minter-cli/config.yml');
    });

    it('falls back to ~/.config on linux', () => {
      expect(
        getUserConfigPath({
          platform: 'linux',
          env: {},
          home: '/home/user',
        }),
      ).toBe('/home/user/.config/minter-cli/config.yml');
    });

    it('uses XDG_CONFIG_HOME on darwin', () => {
      expect(
        getUserConfigPath({
          platform: 'darwin',
          env: { XDG_CONFIG_HOME: '/xdg' },
          home: '/Users/user',
        }),
      ).toBe('/xdg/minter-cli/config.yml');
    });

    it('falls back to ~/.config on darwin', () => {
      expect(
        getUserConfigPath({
          platform: 'darwin',
          env: {},
          home: '/Users/user',
        }),
      ).toBe('/Users/user/.config/minter-cli/config.yml');
    });

    it('ignores a relative XDG_CONFIG_HOME', () => {
      expect(
        getUserConfigPath({
          platform: 'linux',
          env: { XDG_CONFIG_HOME: 'relative/path' },
          home: '/home/user',
        }),
      ).toBe('/home/user/.config/minter-cli/config.yml');
    });

    it('uses APPDATA on windows', () => {
      expect(
        getUserConfigPath({
          platform: 'win32',
          env: { APPDATA: 'C:\\Users\\user\\AppData\\Roaming' },
          home: 'C:\\Users\\user',
        }),
      ).toBe('C:\\Users\\user\\AppData\\Roaming\\minter-cli\\config.yml');
    });

    it('falls back to AppData\\Roaming on windows', () => {
      expect(
        getUserConfigPath({
          platform: 'win32',
          env: {},
          home: 'C:\\Users\\user',
        }),
      ).toBe('C:\\Users\\user\\AppData\\Roaming\\minter-cli\\config.yml');
    });
  });

  describe('extractMinterUrl', () => {
    it('extracts a valid minter.urlapi', () => {
      expect(
        extractMinterUrl('minter:\n  urlapi: https://example.com/v2\n'),
      ).toBe('https://example.com/v2');
    });

    it('rejects a config without minter.urlapi', () => {
      expect(() => extractMinterUrl('minter: {}\n')).toThrow(
        'Default config has no minter.urlapi',
      );
    });

    it('rejects a non-http URL', () => {
      expect(() =>
        extractMinterUrl('minter:\n  urlapi: ftp://example.com/v2\n'),
      ).toThrow('minter.urlapi must use http or https');
    });
  });

  describe('ensureUserConfig', () => {
    it('creates a config with the remote minter.urlapi', async () => {
      const result = await ensureUserConfig({
        platform: 'linux',
        env: {},
        home,
        fetchMinterUrl: jest
          .fn<Promise<string>, []>()
          .mockResolvedValue('https://remote.example/v2'),
      });

      expect(result).toEqual({
        path: userConfigPath(),
        created: true,
        usedFallback: false,
      });

      const content = readFileSync(userConfigPath(), 'utf8');
      expect(content).toContain('urlapi: https://remote.example/v2');
      expect(content).toContain('wallet:\n  chain_id: 1\n');
      expect(content).toContain(
        '  seed_phrase: one two ... # this SECRET !!!\n',
      );

      if (process.platform !== 'win32') {
        expect(statSync(userConfigPath()).mode & 0o777).toBe(0o600);
      }
    });

    it('does not overwrite an existing config', async () => {
      mkdirSync(dirname(userConfigPath()), { recursive: true });
      writeFileSync(
        userConfigPath(),
        'minter:\n  urlapi: https://keep.me/v2\n',
      );

      const fetchMinterUrl = jest
        .fn<Promise<string>, []>()
        .mockResolvedValue('https://remote.example/v2');
      const result = await ensureUserConfig({
        platform: 'linux',
        env: {},
        home,
        fetchMinterUrl,
      });

      expect(result.created).toBe(false);
      expect(fetchMinterUrl).not.toHaveBeenCalled();
      expect(readFileSync(userConfigPath(), 'utf8')).toContain(
        'https://keep.me/v2',
      );
    });

    it('falls back to localhost when the download fails', async () => {
      const result = await ensureUserConfig({
        platform: 'linux',
        env: {},
        home,
        fetchMinterUrl: jest
          .fn<Promise<string>, []>()
          .mockRejectedValue(new Error('offline')),
      });

      expect(result.usedFallback).toBe(true);
      expect(result.created).toBe(true);
      expect(readFileSync(userConfigPath(), 'utf8')).toContain(
        `urlapi: ${ConfigConst.DEFAULT_MINTER_URLAPI}`,
      );
      expect(warnSpy).toHaveBeenCalled();
    });

    it('falls back to localhost when the remote URL is invalid', async () => {
      const result = await ensureUserConfig({
        platform: 'linux',
        env: {},
        home,
        fetchMinterUrl: jest
          .fn<Promise<string>, []>()
          .mockResolvedValue('ftp://remote.example/v2'),
      });

      expect(result.usedFallback).toBe(true);
      expect(readFileSync(userConfigPath(), 'utf8')).toContain(
        `urlapi: ${ConfigConst.DEFAULT_MINTER_URLAPI}`,
      );
    });
  });

  describe('resolveConfigPath', () => {
    it('uses an explicitly provided config path', async () => {
      const configPath = join(tempRoot, 'custom.yml');
      writeFileSync(configPath, 'minter: {}\n');

      await expect(
        resolveConfigPath(configPath, {
          platform: 'linux',
          env: {},
          home,
          cwd: tempRoot,
        }),
      ).resolves.toBe(configPath);
    });

    it('rejects a missing explicit config path', async () => {
      const configPath = join(tempRoot, 'missing.yml');

      await expect(
        resolveConfigPath(configPath, {
          platform: 'linux',
          env: {},
          home,
          cwd: tempRoot,
          fetchMinterUrl: jest
            .fn<Promise<string>, []>()
            .mockRejectedValue(new Error('unexpected fetch')),
        }),
      ).rejects.toThrow(`Config file not found: ${configPath}`);
    });

    it('prefers ./config.yml over the user config', async () => {
      const localConfigPath = join(tempRoot, 'config.yml');
      writeFileSync(localConfigPath, 'minter: {}\n');
      mkdirSync(dirname(userConfigPath()), { recursive: true });
      writeFileSync(userConfigPath(), 'minter: {}\n');

      const fetchMinterUrl = jest.fn<Promise<string>, []>();

      await expect(
        resolveConfigPath(ConfigConst.DEFAULT_CONFIG_FILE, {
          platform: 'linux',
          env: {},
          home,
          cwd: tempRoot,
          fetchMinterUrl,
        }),
      ).resolves.toBe(localConfigPath);
      expect(fetchMinterUrl).not.toHaveBeenCalled();
    });

    it('uses the user config when ./config.yml is missing', async () => {
      mkdirSync(dirname(userConfigPath()), { recursive: true });
      writeFileSync(userConfigPath(), 'minter: {}\n');

      const fetchMinterUrl = jest.fn<Promise<string>, []>();

      await expect(
        resolveConfigPath(ConfigConst.DEFAULT_CONFIG_FILE, {
          platform: 'linux',
          env: {},
          home,
          cwd: tempRoot,
          fetchMinterUrl,
        }),
      ).resolves.toBe(userConfigPath());
      expect(fetchMinterUrl).not.toHaveBeenCalled();
    });

    it('creates the user config when no config exists', async () => {
      const fetchMinterUrl = jest
        .fn<Promise<string>, []>()
        .mockResolvedValue('https://remote.example/v2');

      await expect(
        resolveConfigPath(ConfigConst.DEFAULT_CONFIG_FILE, {
          platform: 'linux',
          env: {},
          home,
          cwd: tempRoot,
          fetchMinterUrl,
        }),
      ).resolves.toBe(userConfigPath());

      expect(fetchMinterUrl).toHaveBeenCalledTimes(1);
      expect(readFileSync(userConfigPath(), 'utf8')).toContain(
        'https://remote.example/v2',
      );
    });

    it('does not fall back to the user config for a custom missing path', async () => {
      mkdirSync(dirname(userConfigPath()), { recursive: true });
      writeFileSync(userConfigPath(), 'minter: {}\n');

      await expect(
        resolveConfigPath('custom.yml', {
          platform: 'linux',
          env: {},
          home,
          cwd: tempRoot,
          fetchMinterUrl: jest
            .fn<Promise<string>, []>()
            .mockRejectedValue(new Error('unexpected fetch')),
        }),
      ).rejects.toThrow(
        `Config file not found: ${join(tempRoot, 'custom.yml')}`,
      );
    });
  });

  it('loads the generated config through ConfigMinterService', async () => {
    const result = await ensureUserConfig({
      platform: 'linux',
      env: {},
      home,
      fetchMinterUrl: jest
        .fn<Promise<string>, []>()
        .mockResolvedValue('https://remote.example/v2'),
    });

    const config = new ConfigMinterService(result.path);

    expect(config.minter().urlapi).toBe('https://remote.example/v2');
    expect(config.wallet()).toEqual({
      seed_phrase: 'one two ...',
      private_key: null,
      chain_id: 1,
    });
  });
});
