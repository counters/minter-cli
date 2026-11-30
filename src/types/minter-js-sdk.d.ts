// Minimal typings for minter-js-sdk (the package ships no .d.ts files).
// Covers only the API surface used by minter-cli.

declare module 'minter-js-sdk' {
  export interface TxParams {
    type: string;
    chainId?: number;
    gasCoin?: number | string;
    data: Record<string, unknown>;
    [key: string]: unknown;
  }

  export interface PostTxOptions {
    privateKey?: string;
    seedPhrase?: string;
    gasRetryLimit?: number;
    nonceRetryLimit?: number;
    mempoolRetryLimit?: number;
  }

  export interface PostTxResponse {
    hash: string;
    [key: string]: unknown;
  }

  export interface MinterOptions {
    apiType?: string;
    baseURL?: string;
    chainId?: string;
  }

  export class Minter {
    constructor(options?: MinterOptions);

    postTx(
      txParams: TxParams,
      options?: PostTxOptions,
    ): Promise<PostTxResponse>;
  }

  export const TX_TYPE: {
    readonly SEND: '0x01';
    readonly SET_CANDIDATE_ON: '0x0A';
    readonly SET_CANDIDATE_OFF: '0x0B';
    readonly [key: string]: string;
  };
}
