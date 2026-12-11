import MinterApi from 'minter-typescript-sdk';
import { GetMinterApi } from './GetMinterApi';
import MinterType from '../config/minter/MinterType';

jest.mock('minter-typescript-sdk', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({})),
}));

const MinterApiMock = MinterApi as unknown as jest.Mock;

class TestGetMinterApi extends GetMinterApi {
  build(config: MinterType) {
    return this.getMinterApi(config);
  }
}

function minterConfig(overrides: Partial<MinterType> = {}): MinterType {
  return {
    urlapi: 'http://localhost:8843/v2',
    timeout: 5,
    http_headers: null,
    grpc: false,
    grpc_hostname: 'localhost',
    grpc_port: 8842,
    grpc_deadline: 30000,
    ...overrides,
  };
}

describe('GetMinterApi', () => {
  beforeEach(() => {
    MinterApiMock.mockClear();
  });

  it('passes http headers and timeout in milliseconds to the sdk', () => {
    new TestGetMinterApi().build(
      minterConfig({ http_headers: { Authorization: 'Bearer token' } }),
    );

    expect(MinterApiMock).toHaveBeenCalledWith(null, {
      raw: 'http://localhost:8843/v2/',
      timeout: 5000,
      headers: [{ Authorization: 'Bearer token' }],
    });
  });

  it('passes null headers when http_headers is not set', () => {
    new TestGetMinterApi().build(minterConfig());

    expect(MinterApiMock).toHaveBeenCalledWith(null, {
      raw: 'http://localhost:8843/v2/',
      timeout: 5000,
      headers: null,
    });
  });
});
