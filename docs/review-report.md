# LedgerPulse Review checkpoint

**Reviewed December 6, 2026 IST.** Codex used the [approved acceptance cases](reconciliation-plan.md) to inspect the compiled TypeScript engine, the browser's import and report flow, and the tests. The baseline was commit `a86d61c9d3cc0ad5c445073f1fe9b30925573316`. Its 12 tests passed before the two cases below were reproduced with synthetic records.

| Finding | Input | Before | After |
| --- | --- | --- | --- |
| The four-invoice search cap was silent. | Five open invoices for ₹1,000 each, one ₹5,000 credit, and no payment advice. | **Unmatched** with no search-limit message. | **Search limited** with an explanation. All five invoices stay open. The regression test also verifies that a ₹4.50 credit is unmatched against five ₹1 invoices. |
| An overlapping claim hid the shortfall arithmetic. | Two deposits claim the same ₹1,000 invoice. One shows a ₹50 documented fee and a ₹900 credit. The other shows a ₹0 fee and a ₹1,000 credit. | Both deposits needed review. The first showed its fee but omitted the expected credit and remaining difference. | Both deposits still need review. The first shows a ₹950 expected credit, ₹900 observed credit, and +₹50 shortfall alongside the conflict reason. JSON preserves the same figures, and the ₹1,000 invoice stays open. |

## Reproduce and inspect

Run from the repository root with Node.js 22 or later.

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run preview
```

Dependency installation, typechecking, all 14 tests, the static build, and the browser module syntax check passed in fresh archives with the Review fixes applied on Node.js 22.23.5 and 24.23.0. The workspace also passed on Node.js 25.2.0. The [regression tests](../test/ledger.test.mjs) include both findings. To check their browser presentation, use **Import CSVs** and the supplied templates to enter the amounts above. Give the invoices and bank deposits the same customer name. Use the same invoice ID in both payout rows for the overlap case and leave `allocated_amount` empty. Select **Export report** to inspect the math in integer paise. Deposit status determines whether the amounts were applied to invoice balances.

A fresh Chromium context loaded the local preview at 375px. The review verified the two fixes, both candidate invoice pairs, keyboard confirmation of `ADVICE-112`, the documented payout and original shortfall samples, preservation of the previous report after a conflicting duplicate import, and a ₹5,000 balance after two documented installments on a ₹60,000 invoice. A customer name containing `&` and angle brackets appeared as text. The browser emitted no application errors and made only same-origin GET requests. Local and session storage were empty after the walkthrough.

## Submission follow-up

The two-model comparison proposed in the working plan remains open. The public repository still needs the tracked `AGENTS.md`, verified documentation, a signed-out release check, and an observed run from a real automation trigger. The local GitHub Actions drafts both run tests before installing the pinned TypeScript dependency. Add `npm ci` before testing in each workflow when it is prepared for its checkpoint. The challenge also asks for the models used. [Official challenge requirements](https://www.geeksforgeeks.org/build-with-codex-access-code#challenge)
