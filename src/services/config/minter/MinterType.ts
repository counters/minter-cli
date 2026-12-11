type MinterType = {
  urlapi: string;
  timeout: number; // request timeout in seconds
  http_headers: Record<string, string> | null;
  grpc: boolean;
  grpc_hostname: string;
  grpc_port: number;
  grpc_deadline: number;
};

export default MinterType;
