import { ConfigConst } from '../ConfigConst';
import MinterType from './MinterType';

function YamlMinter(obj: Record<string, unknown>): MinterType {
  return {
    urlapi:
      (obj.urlapi as string | undefined) || ConfigConst.DEFAULT_MINTER_URLAPI,
    timeout: (obj.timeout as number | undefined) || 60,
    http_headers:
      (obj.http_headers as Record<string, string> | undefined) || null,
    grpc: obj.grpc === true,
    grpc_hostname: (obj.grpc_hostname as string | undefined) || '127.0.0.1',
    grpc_port: (obj.grpc_port as number | undefined) || 8842,
    grpc_deadline: (obj.grpc_deadline as number | undefined) || 30000,
  };
}
export default YamlMinter;
