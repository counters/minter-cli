// Minimal typings for minterjs-wallet (the package ships no .d.ts files).
// Covers only the API surface used by minter-cli.

declare module 'minterjs-wallet' {
  export class Wallet {
    readonly mnemonic: string;
    readonly privKey: Buffer;
    readonly pubKey: Buffer;

    getMnemonic(): string;
    getPrivateKey(): Buffer;
    getPrivateKeyString(): string;
    getPublicKey(): Buffer;
    getPublicKeyString(): string;
    getAddress(): Buffer;
    getAddressString(): string;
  }

  export function generateWallet(path?: string): Wallet;
  export function walletFromMnemonic(mnemonic: string, path?: string): Wallet;
  export function walletFromPrivateKey(privateKey: string | Buffer): Wallet;
  export function generateMnemonic(): string;
  export function isValidMnemonic(mnemonic: string): boolean;
}
