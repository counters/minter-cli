/**
 * Normalizes an unknown rejection reason into an Error instance.
 * minter-js-sdk rejects with plain API objects, so extract a readable message.
 */
export function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }
  const response = (
    error as { response?: { data?: { error?: unknown } } } | null | undefined
  )?.response;
  const reason = response?.data?.error ?? response ?? error;
  if (typeof reason === 'string') {
    return new Error(reason);
  }
  try {
    return new Error(JSON.stringify(reason));
  } catch {
    return new Error(String(reason));
  }
}
