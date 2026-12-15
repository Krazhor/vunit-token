# VUNIT public website

Static, Spanish-language public presentation of Venezuela Unida. The official English disclaimer is preserved in the footer. Token issuance and pool values are clearly marked as planned; no live mint, pool or market price is invented.

## Local commands

Run from the repository root:

```bash
npm run web:package
npm run web:preview
npm run web:test
```

The preview is at http://127.0.0.1:8790. Browser tests start their own isolated preview on port 8791. If needed, set BROWSER_EXECUTABLE to an existing compatible Chromium, or install the Playwright browser normally.

## Deployable output

- web/dist/ contains the eight public files.
- web/artifacts/vunit-web.zip contains those files, with index.html at archive root.
- web/artifacts/build-report.json records artifact size and the exact allowlist.

The package intentionally excludes the token CLI, signer, keys, .env, deployment state, node_modules and full repository. It is suitable for static hosting. No hosting account or provider resources have been created, and no domain is registered.

The build uses no new packages or remote downloads. Public runtime uses no wallet SDK, analytics, external fonts, backend or database. The testing panel calls the public Solana Devnet RPC only after an explicit click; it uses read-only getGenesisHash, getBalance and, when a verified mint is configured, getTokenSupply. The calculator is an educational constant-product model without fees; it neither quotes Raydium nor performs trades.

## Validation

Browser tests passed at desktop, mobile and 320px width: page reflow, FAQ, educational calculator, input constraints, keyboard skip link, public JSON, missing-page behavior, private-path isolation and reduced-motion preference. No runtime errors or automatic external requests were observed. Explicit RPC queries are covered with browser fixtures, including failed network and rate-limit responses. Screenshots are in docs/validation/. The static artifact is subject to a 100 kB build budget.

## Hosting cost constraint

User requires free temporary hosting. No AWS deployment is authorized if it could incur charges. AWS credentials and plan eligibility are not configured in this environment. For AWS, distinguish the new Amplify Basic plan from legacy Amplify Hosting; verify plan, overage behavior, shared account usage and separately billed services before any creation. A budget notification alone is not a hard spending cap.

The initial version was manually published by the user on Cloudflare Workers at https://venezuela-unida.panamericaoo.workers.dev/. This local update has not been published: no Cloudflare session or deployment token is configured here. A free provider subdomain avoids domain-registration and DNS-hosted-zone costs. Public content must remain explicit about the project's undeployed state. Keep the local administrative signer off public hosting.

## Test Devnet from the website

Open the Pruebas section and leave Devnet pública selected. Consultar Devnet first verifies the public RPC genesis, then reads the technical wallet balance. It does not request faucet funds, create a mint, connect Phantom or sign transactions. A zero balance is a successful read, not a connection failure. RPC limits or CORS restrictions are displayed as errors; they are never rendered as a zero balance.

Select Localnet to inspect the archived local issuance report, with its date, exact supply, authorities and transaction signatures. This is not live data and does not become visible in public Devnet explorers. The public build copies only allowlisted public fields into network-status.json. Keys, environment files, machine paths and raw deployment state are excluded. Public Devnet mint/pool remain null until an actual verified public deployment is explicitly configured.

To update the existing Cloudflare site, upload web/artifacts/vunit-web.zip as a new static deployment for the same Worker. Do not upload the repository or the local administrative signer. Provider Free-plan settings remain unchanged by this package.


The archived Localnet view now includes the verified CPMM pool: exact VUNIT/MOCK-USDC reserves, founder VUNIT balance, LP token receipt, LP share using the protocol accounting denominator, fee rate, unlocked-liquidity disclosure and a non-broadcast swap simulation. MOCK-USDC is explicitly labelled as a local, non-Circle asset. Local mint authority remains present; the local fixture does not represent final production governance. These fields come from selected public observations in pool-verification.json and swap-verification.json; no runtime backend or new hosting service was added. This update is packaged locally and requires a new static upload to the existing Cloudflare Worker.


Public Devnet milestone: verified mint and 10,000-token issuance are now included in the report. The build accepts a public Devnet mint only when its verification snapshot matches the deployment address, decimals, exact supply and issuance signature. It renders the Devnet mint in the public explorer link and enables read-only getTokenSupply on explicit consultation. Mint authority is retained; metadata and public pool are still pending. Mainnet remains unlaunched.
