# Tokenomics

VUNIT uses a classic SPL mint with nine decimals and exactly 10,000 units, represented as `10000000000000` base units. All issuance, deposit amounts and swap formulas use integer arithmetic. Floating point is limited to approximate dashboard valuations.

The founder initially receives 100%. The planned initial pool consumes 1,000 VUNIT (10%) and 100 USDC, leaving 9,000 VUNIT (90%) under founder control. This concentration creates substantial price and governance-of-treasury risk; no vesting contract or restrictions prevent founder sales. Publish these facts prominently before launch.

No airdrops, custom transfer tax, sell restrictions, confiscation or hidden issuance are implemented. The freeze authority starts absent. A mint is not a fixed-supply asset until its initial amount is verified and the mint authority has actually been set to null. The project explicitly requires approval for that irreversible operation on either network.

The initial ratio gives 0.10 USDC per VUNIT, 1,000 USDC nominal FDV and 200 USDC nominal pool TVL, assuming USDC is worth one USD. This is a reserve ratio, not a guaranteed execution price. A finite trade changes the ratio, incurs exchange fees, slippage and potentially priority fees. The founder cannot sell 9,000 VUNIT for its 900 USDC spot valuation against only 100 USDC of initial quote reserves.
