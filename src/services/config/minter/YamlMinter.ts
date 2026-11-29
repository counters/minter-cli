import { ConfigConst } from '../ConfigConst';
import MinterType from './MinterType';

function YamlMinter(obj: Record<string, any>): MinterType {
  return {
    urlapi: obj.urlapi || ConfigConst.DEFAULT_MINTER_URLAPI,
    timeout: obj.timeout || 60,
    http_headers: obj.http_headers || null,
    grpc: obj.grpc === true,
    grpc_hostname: obj.grpc_hostname || '127.0.0.1',
    grpc_port: obj.grpc_port || 8842,
    grpc_deadline: obj.grpc_deadline || 30000,
  };
}
export default YamlMinter;
