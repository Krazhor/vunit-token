import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getAccount, getMint, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { network, assertNetwork, connection, mintAddress, owner, state, root, print } from '../src/runtime.js';
import { SUPPLY } from '../src/math.js';
if (network !== 'devnet') throw Error('Public Devnet verification must use --network devnet');
await assertNetwork();
const s = state(); const mint = await getMint(connection, mintAddress());
assert.equal(mint.supply, SUPPLY); assert.equal(mint.decimals, 9); assert.equal(mint.freezeAuthority, null);
const ata = getAssociatedTokenAddressSync(mintAddress(), owner()); const account = await getAccount(connection, ata);
assert(account.owner.equals(owner())); assert.equal(account.amount, SUPPLY);
for (const operation of ['token:create', 'token:mint']) {
 const signature = s.transactions[operation]; assert(signature, `${operation} signature missing`);
 const tx = await connection.getTransaction(signature, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 });
 assert(tx?.meta); assert.equal(tx.meta.err, null);
}
const report = { network, observedAt: new Date().toISOString(), mint: mintAddress().toBase58(), founder: owner().toBase58(), ata: ata.toBase58(), supplyBaseUnits: mint.supply.toString(), supplyTokens: '10000', founderBalanceBaseUnits: account.amount.toString(), decimals: mint.decimals, mintAuthority: mint.mintAuthority?.toBase58() ?? null, freezeAuthority: null, fixedSupply: mint.mintAuthority === null, metadataVerified: false, pool: null, transactions: s.transactions };
writeFileSync(resolve(root, 'deployments/devnet/verification.json'), JSON.stringify(report, null, 2) + '\n'); print(report);
