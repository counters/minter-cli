import YamlMinter from './YamlMinter';

describe('YamlMinter', () => {
  it('uses defaults when the section is empty', () => {
    const minter = YamlMinter({});

    expect(minter.timeout).toBe(60);
    expect(minter.http_headers).toBeNull();
  });

  it('passes timeout and http_headers from the config as is', () => {
    const minter = YamlMinter({
      timeout: 5,
      http_headers: { Authorization: 'Bearer token' },
    });

    expect(minter.timeout).toBe(5);
    expect(minter.http_headers).toEqual({ Authorization: 'Bearer token' });
  });
});
