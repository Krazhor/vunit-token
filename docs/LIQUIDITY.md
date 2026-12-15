# Liquidity ownership and disclosure

## Intended custody

The founder supplies 1,000 VUNIT and 100 USDC to a Raydium CPMM pool. Devnet uses the technical wallet; Mainnet uses the configured Phantom public address. The founder receives redeemable LP tokens into the founder ATA, apart from the protocol's minimum liquidity reserve. No script burns, transfers or locks LP tokens. Withdrawal preparation does not broadcast anything.

Raydium's minimum unavailable liquidity is 100 raw LP units. The pool accounting denominator includes this reserve; using only the circulating LP mint supply would overstate ownership. The dashboard reports both denominators and divides founder LP balance by the pool's `lpAmount`. Verify actual LP receipt and founder reserve after creation, rather than assuming 100% ownership. [Raydium instruction reference](https://docs.raydium.io/products/cpmm/instructions).

## Public lock statement

**No lock has been created or authorized by this project. No public pool exists yet; a separate local fixture is documented below.** Once launched without a lock, founder-held LP tokens can be redeemed for proportional reserves, subject to pool status and protocol rules. This is a material liquidity-removal risk. An external transfer, lock or pool pause can change practical withdrawal conditions; current CLI reports the project's own lock policy, not a comprehensive custody audit.

A withdrawal needs a separate explicit decision and disclosure of the affected amount and consequences. `pool:withdraw-prepare --lp-base-units N` exports an unsigned instruction set. There is no automatic withdrawal command. Do not treat this as a timelock.

## Pricing and fees

For VUNIT reserve x and USDC reserve y, the reference invariant is x*y=k. The initial marginal price is (y/10^6)/(x/10^9). Quotes subtract the live trade fee with integer ceiling and compute output with integer floor. Minimum output applies the selected slippage tolerance. Price impact here includes the fee and finite trade movement from the pre-trade marginal price.

LP trading fees remain within reserves. Protocol and fund shares belong to their respective protocol destinations. The dashboard displays live rates and accrued protocol/fund balances; it does not label those balances as founder income. Separating the founder's cumulative earned fees from deposits, withdrawals, donations and price changes requires complete history, so an unavailable exact LP-fee figure is reported as unavailable rather than zero. Optional creator fees are not enabled by this pool builder. [Raydium fee accounting](https://docs.raydium.io/products/cpmm/fees).

Ownership of LP tokens represents a changing proportional claim on both pool reserves. Buyers pay the pool; they do not directly pay the founder wallet. Other users can add liquidity and dilute the founder's percentage while contributing assets. Trades change composition. USDC depeg, impermanent loss, thin liquidity and protocol upgrades remain risks.

## Lock alternatives investigated

Raydium Burn & Earn retains an economic fee right through a transferable Fee Key NFT, but makes principal permanently non-withdrawable. It is **not a temporary lock** and is not implemented or authorized here. [Official Burn & Earn documentation](https://docs.raydium.io/user-flows/burn-and-earn).

A temporary escrow for fungible LP tokens could preserve beneficial ownership and unlock at a timestamp. Ordinary CPMM LP fees stay in the underlying reserves during escrow, becoming redeemable with principal after unlock; a claimable fee stream during the lock requires a specific audited protocol design. No third-party temporary-lock provider or fee quote has been validated. Choosing one needs program/address verification, audit review, beneficiary and unlock timestamp checks, an exact fee quote and explicit authorization. No unsupported promise of early fee collection is made.

Streamflow is a candidate for a fixed-date LP-token escrow: its [Token Lock FAQ](https://docs.streamflow.finance/en/articles/9670511-token-lock-faq) describes a chosen recipient, unlock date, and optional transferability chosen at creation. It does not allow early access. Its generic lock does not establish a separately claimable CPMM fee stream while principal is locked. Program-level verification and an exact fee quote remain pending; this is research, not an endorsed or configured provider. No lock was created.


## Local fixture observation

A CPMM pool now exists only on the local validator, with 1,000 VUNIT and 100 MOCK-USDC. MOCK-USDC is locally issued and has no Circle backing or monetary value. Founder LP custody, the 100-raw-unit minimum reserve and the 0.10 initial ratio were verified. This is not a public launch or a locked pool. No mint authority was revoked; the local-only fixture flag is rejected on public networks. Full evidence is in deployments/localnet/pool-verification.json.
