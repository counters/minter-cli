import WalletType from './WalletType';

function YamlWallet(obj: Record<string, unknown>): WalletType {
  if (obj.private_key && obj.seed_phrase) {
    throw new Error(
      'Set either wallet.private_key or wallet.seed_phrase, not both',
    );
  }
  return {
    seed_phrase: (obj.seed_phrase as string | undefined) || null,
    private_key: (obj.private_key as string | undefined) || null,
    chain_id: (obj.chain_id as number | undefined) || 2,
  };
}
export default YamlWallet;
