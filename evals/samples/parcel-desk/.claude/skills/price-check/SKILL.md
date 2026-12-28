---
name: price-check
description: Compares the price table in the code with the price list of the carrier. Use when the prices or the weights change.
allowed-tools: Bash(npm test *)
---

1. Read the table "Prices" in `docs/carrier-interface.md`.
2. Compare each step with `STEPS` in `src/price.js`: the weight in grams and the price in cents.
3. Run `npm test`.
4. List each difference. Do not change the prices: a person decides.
