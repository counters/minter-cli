import MinterType from '../config/minter/MinterType';

/**
 * Returns node status from the HTTP API `/status` endpoint.
 *
 * TODO: replace with MinterApi.getStatus() once minter-typescript-sdk provides it.
 */
export async function getStatus(
  config: MinterType,
): Promise<Record<string, any>> {
  const url = `${config.urlapi.replace(/\/+$/, '')}/status`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(config.timeout * 1000),
  });
  if (!response.ok) {
    throw new Error(
      `Status request failed: ${response.status} ${response.statusText}`,
    );
  }
  return (await response.json()) as Record<string, any>;
}
