export function assertPoolMintPolicy(network: string, fixedSupply: boolean, allowLocalMintAuthority: boolean) {
  if (fixedSupply) return;
  if (network === 'localnet' && allowLocalMintAuthority) return;
  throw new Error('Mint authority must be explicitly revoked before creating the pool. A disclosed local fixture may use --allow-local-mint-authority only on localnet.');
}
