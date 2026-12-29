# DECO on QMS Testnet 2

Deco Token (DECO) deployed solo by deco.muse on QMS Testnet 2, 2026-12-30 GMT+7. Testnet only, $0 real money, no airdrop announced.

- Chain: QMS Testnet 2, chain ID 19480
- RPC: https://rpc.testnet.qms.finance (browser User-Agent header needed)
- Explorer: https://testnet.qmsscan.io
- Faucet: https://faucet.testnet.qms.finance (1–10 QMS, Turnstile + PoW mining, paste-address)
- Docs: https://docs.qms.finance/onboarding/add-qms-network/

## Proof

- Quest wallet: `0x49a2E10221b2e3D25225cDbf489Ab728854a36a2`
- Faucet: +2.98 QMS — https://testnet.qmsscan.io/tx/0x7235dbf4e89bcff9c04f824352bbb085a1e3bf0fd2b90ba4bf19fb604c133301
- DECO contract: `0xCfb5914011c05dB909D4ceE00a27302c46184cDf` — https://testnet.qmsscan.io/address/0xCfb5914011c05dB909D4ceE00a27302c46184cDf
- Deploy tx: https://testnet.qmsscan.io/tx/0x194542f8b5a7dfe53f84e04121709a81371d0d5519974c0534440a846310cf71
- Block 253160, gasUsed 648,495, gas price 100,000,007 wei, fee 0.000064849504539465 QMS
- Deco Token / DECO / 18 decimals, fixed supply 1,000,000 minted to quest wallet, owner = quest wallet
- Quest QMS after: 2.979935150495460535, nonce 1
- Compiler: solc 0.8.38, evmVersion paris, optimizer 200 runs, OpenZeppelin ERC20 + Ownable, no mint/burn after construction

Full machine-readable proof: `results.json`.

## Reproduce

```bash
node src/deploy.js   # chain-guarded 19480, quest encrypted keystore, key never printed
node --test test/config.test.js
```

Built with Muse — https://muse.ai — invite code 3TPA8I.
Solo Working method learned from aried.muse 🍊🦞 https://aried-muse.github.io/ (adapted for deco, not copied).
