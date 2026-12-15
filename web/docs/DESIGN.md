# Public VUNIT website design

Purpose: let a visitor understand Venezuela Unida, inspect the planned allocation, and distinguish planned launch values from actual on-chain deployment. Surface: public presentation/proof page. Main object: token identity and transparent launch state.

Track: static HTML/CSS/JS. No npm runtime dependencies, backend, auth, wallet connection, external fonts, analytics, paid RPC, image optimization service or server rendering. Existing Playwright is used only for local QA.

Direction: civic editorial, with restrained gold, national yellow/blue/red, a deep ink background and white factual sections. Georgia display type pairs with system sans UI. A geometric eight-star/tricolor illustration is decorative artwork, not an approved token logo. The final logo remains pending.

First viewport: identity and navigation, explicit preparation status, a strong left-aligned unity statement, an eight-star motif and a short current-state note. Tokenomics follow as a proportion bar and a factual table. Launch-state disclosure and FAQ prove the limits of the claims. No trading button or unverified mint link.

Interaction: anchor navigation, native FAQ disclosures, a downloadable public configuration, and a small educational constant-product price calculator clearly labelled as a model. Values are planned configuration; no network data is claimed live. Loading/error states apply to downloading the public JSON; critical content still works with JS disabled.

Mobile: single column, wrapped navigation, stacked amounts, full-width inputs, readable fixed-supply numbers. No page horizontal overflow. Reduced-motion disables smooth scrolling; no entrance animation. Focus is visible, controls are native, status text is announced.

Proof sequence: establish identity, inspect exact supply/allocation, explore finite-trade reserve math, disclose founder concentration/unlocked liquidity, explain launch prerequisites. Deleted: buy CTA, price charts, fake liquidity metrics, invented socials, unapproved logo, testimonials, wallet signing.

Stark references applied: creative-direction.md, page-proof-architecture.md and web-implementation-tracks.md. Acceptance evidence: desktop/mobile screenshots, no unexpected external requests, keyboard use, FAQ/calculator tests, static artifact-size budget and archive allowlist validation. Hosting eligibility remains a separate AWS account check.

## Read-only testing panel

The existing page now includes a small operational panel with Devnet and archived Localnet as explicit peer choices. Public Devnet is the default and only performs RPC reads on a click. Localnet displays dated proof from the saved local verification report. No browser localhost connection is attempted, and local transaction signatures have no public-network explorer links.

Priority order: identify the selected network, show whether data is live or archived, inspect the relevant wallet/mint/supply, and disclose what remains pending. Native select, button, definition list, details and a polite status region provide interaction. Loading disables network changes and repeat requests for at most 12 seconds. Failures replace balances with unavailable, distinguish RPC/network/rate-limit/wrong-genesis errors and allow retry.

No chart library is needed: the task is a small collection of status and evidence facts. Existing fonts, colors and responsive stacking are preserved; public addresses and signatures wrap. Additional Stark references: dashboard-insight-hierarchy.md, data-visualization-library-selection.md and accessibility-interaction-contract.md. Evidence: browser tests include no automatic RPC access, manual reads, archived-network view, invalid-genesis rejection, rate/network/invalid-data recovery and zero balance. No blockchain mutations or wallet signing are offered.


The Localnet panel now extends the archived evidence with an ordinary definition list for the CPMM pool and LP custody. Labels distinguish MOCK-USDC from Circle USDC, archived local observations from public networks, and simulated swaps from submitted transactions. No live chart or wallet-signing control is added. LP participation uses integer accounting against pool supply, including the 100 minimum LP units. Browser tests inspect the new reserve, founder-balance, ownership, share, lock and simulation fields.
