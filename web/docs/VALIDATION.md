# Public website validation

Local browser QA passed on 2026-12-15 with existing Playwright and an existing Chromium binary. No additional browser was installed.

Verified at 1440px, 390px and 320px: layout without horizontal overflow, actual preparation status, public JSON download, eight-file artifact below the 100kB build budget, FAQ interaction, educational calculator and invalid inputs, keyboard skip navigation, reduced-motion handling, missing-page responses and no access to local key/environment/signer paths. No automatic external requests or page runtime errors were observed. The Devnet panel makes explicit read-only RPC requests when clicked; mocked browser tests cover success, zero funds, wrong genesis, rate limits, invalid balances and network failure. The Localnet view displays dated local evidence and no public explorer links.

Desktop and mobile full-page screenshots are in validation/. Visual inspection confirmed the identity and planned-state label, readable section hierarchy and mobile stacking. This is not a full accessibility audit. No hosting deployment, real wallet interaction or blockchain state change was tested or performed.

The static deployment ZIP is approximately 9 kB compressed. It contains only public website files. The 22 kB uncompressed size excludes HTTP overhead and is a payload measurement, not a hosting quota guarantee. Provider account terms and free-plan limits must be checked before publication.


A separate live-browser RPC check succeeded on 2026-12-15: the Devnet genesis matched and the technical wallet balance was initially 0 SOL. This was a real read-only network query, not the fixture that uses a synthetic 0.5 SOL balance. The observed result and screenshot are saved as validation/live-devnet-query.json and validation/testing-devnet-live.png. The public Devnet mint remains undeployed.


Local pool panel validation: browser checks now assert exact 1,000 VUNIT / 100 MOCK-USDC reserves, 9,000 founder VUNIT, verified LP custody, 99.999999% participation including protocol minimum liquidity, unlocked status and a non-broadcast sell simulation. The actual local validator integration independently checked raw pool/vault/token/LP accounts and repeated commands. The separate swap test simulated a signed sell transaction without submission and confirmed unchanged actual balances. The website still displays archived local data; this package has not been uploaded to Cloudflare by the agent.


After user funding, the public Devnet mint and exactly 10,000 issued tokens were verified. The latest live browser check reads the correct genesis, SOL balance and getTokenSupply for mint HLurmfCZN1vqZoU48mEganGKSFyoXjdDRH9YRycxvm8t. The live-devnet-query.json and testing-devnet-live.png evidence now reflect this funded, issued-token state. Metadata, mint-authority revocation and the public pool remain pending.
