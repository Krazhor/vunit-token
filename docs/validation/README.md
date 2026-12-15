# Validation evidence

TypeScript typechecking and 12 unit/safety tests passed. Tests cover exact supply and allocation, decimal validation, fee rounding, constant-product behavior, slippage bounds, founder sell-value limits, round-trip loss, unknown-network rejection and Mainnet write denial without preparation flags.

The browser test exercises the empty preparation state, missing Phantom, disabled signing, desktop/mobile reflow, a mocked successful RPC simulation and the explicit acknowledgement gate. Screenshots show a 1280px desktop, a 390px mobile empty state and a reviewed test fixture. No signing action was clicked and no real wallet was connected. These checks do not verify a real Phantom signature, chain execution or full accessibility compliance.

Reproduce with npm run signer in one terminal, then npm run test:browser in another. Install the compatible Chromium with npx playwright install chromium if absent, or provide BROWSER_EXECUTABLE pointing to an existing Chromium. This run reused /root/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome instead of installing another browser. npm test does not require a browser.

Manual desktop/mobile screenshot inspection confirmed readable states and no horizontal page overflow. Keyboard controls use native elements and visible focus; assistive-technology and real-wallet integration remain untested.
