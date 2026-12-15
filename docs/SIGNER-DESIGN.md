# Local transaction review design

User/job: the founder reviews an explicitly prepared production transaction and authorizes it through Phantom. Surface: trust/transaction-review flow; the transaction is the primary object. Implementation: static native HTML/CSS/JS with the existing web3.js browser bundle and a loopback-only file server. No new UI framework or external fonts.

Composition: operation, network, public founder, fees and consequences first; full instructions in an expandable inspection section; connect, simulate, acknowledge and sign in sequence. System sans typography with monospace for instructions and signatures. Neutral warm background, dark blue actions and a restrained gold rule. No animations, decorative charts, official-looking government assets or fabricated logo.

Proof comes from the actual prepared transaction and live simulation. Empty preparation, missing Phantom, wrong wallet, RPC failure, expired blockhash, rejected simulation, rejected signature and confirmed/submitted states retain a readable status and recovery instructions. Signing is disabled until simulation and explicit acknowledgement. On narrow screens the definition list becomes vertical; addresses wrap. Native buttons, checkbox labels, visible focus and live status announcements support keyboard use.

References applied: Stark form-state-validation-system.md and accessibility-interaction-contract.md; implementation track and rendered-quality-gate.md. Browser validation uses fixtures and a stub Phantom provider, never a real signature. Desktop/mobile screenshots and test scope are documented in validation/README.md. Real-extension signing remains unverified.
