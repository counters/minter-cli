import { ContentExporter } from './ContentExporter';

describe('ContentExporter', () => {
  let exporter: ContentExporter;
  let writeSpy: jest.SpyInstance;

  beforeEach(() => {
    exporter = new ContentExporter();
    writeSpy = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const output = () =>
    writeSpy.mock.calls.map((call: unknown[]) => String(call[0])).join('');

  const deepResult = {
    balance: [
      {
        coin: {
          id: 0,
          symbol: 'BIP',
          nested: { level4: { level5: { level6: 'deep value' } } },
        },
        value: 1,
      },
    ],
    transactionCount: '16440',
    multisig: undefined,
  };

  it('prints fully expanded JSON in pretty mode without [Object]', () => {
    exporter.print(deepResult, true, { patches: false, pretty: true });

    const out = output();
    expect(out).not.toContain('[Object]');
    expect(out).toContain('deep value');
    expect(JSON.parse(out)).toEqual({
      balance: deepResult.balance,
      transactionCount: '16440',
    });
  });

  it('prints compact JSON when pretty is disabled', () => {
    exporter.print(deepResult, true, { patches: false, pretty: false });

    const out = output();
    expect(out).not.toContain('\n');
    const parsed = JSON.parse(out) as typeof deepResult;
    expect(parsed.balance[0].coin.nested.level4.level5.level6).toBe(
      'deep value',
    );
  });

  it('does not quote string results and keeps raw output for patches', () => {
    exporter.print('Mx059f5bce7411defbb0772205014dc80d70bb49d7', true, {
      patches: false,
      pretty: true,
    });
    exporter.print('0', true, { patches: false, pretty: false });

    expect(output()).toBe('Mx059f5bce7411defbb0772205014dc80d70bb49d7\n0');
  });

  it('serializes BigInt values as strings', () => {
    exporter.print({ value: 9007199254740993n }, true, {
      patches: false,
      pretty: false,
    });

    expect(JSON.parse(output())).toEqual({ value: '9007199254740993' });
  });

  it('does not print undefined after property names with --patches', () => {
    const infoSpy = jest
      .spyOn(console, 'info')
      .mockImplementation(() => undefined);

    exporter.print({ balance: [{ value: 1 }] }, true, {
      patches: true,
      pretty: true,
    });

    expect(
      infoSpy.mock.calls.map((call: unknown[]) => String(call[0])),
    ).toEqual(['balance', 'balance.0', 'balance.0.value']);
    expect(output()).toBe('');
  });
});
