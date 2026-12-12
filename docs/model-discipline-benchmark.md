# LedgerPulse Codex model and effort record

## Model use by stage

This record lists configurations for the repository work and benchmark runs named below. The [evidence pack](../EVIDENCE.md#codex-models-and-reasoning-effort-used) summarizes model and effort use across the project.

| Stage | Configuration used | Work |
| --- | --- | --- |
| Understand | GPT-6.2 Sol · Medium | Traced invoices, payout reports, and bank credits and checked synthetic money examples. |
| Plan | GPT-6.2 Astra · High | Reviewed the prototype and worked through allocation rules, tradeoffs, and release checks. |
| Build | GPT-6.2 Sol · Medium | Ported the parser and matcher to TypeScript and connected the shared engine to the browser workflow. |
| Test | GPT-6.2 Sol · Medium (GPT-6.2 Astra · High for multi-deposit invariants) | Ran clean-build, keyboard, CSV recovery, and report parity checks, and designed financial invariants across multiple deposits. |
| Review | GPT-6.2 Astra · High (GPT-6.2 Sol · Medium for fixed-input reproductions) | Traced overlapping claims across payouts, bank credits, and invoice balances, and reproduced the search-limit and shortfall findings. |
| Document | GPT-6.2 Sol · Light | Turned setup commands, CSV field definitions, and the judge walkthrough into concise instructions and verified the documented steps. |
| Ship | GPT-6.2 Sol · Medium | Prepared the Pages deployment and checked payment advice, CSV recovery, and report export on the signed-out live app. |
| Automate | GPT-6.2 Sol · Medium | Set up dependency installation, typechecking, tests, the build, and the browser module syntax check in CI. Verified passing Node.js 22 and 24 jobs on both the pull request and the push to main. [PR Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48974029427) · [Main Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48978374391) |

The CLI run headers verify both configurations in the controlled comparison.

## Controlled Review comparison

On December 6, 2026 IST, two fresh read-only Codex CLI sessions received the same prompt and inputs in separate archives of [`a86d61c`](https://github.com/vatsrounak/ledgerpulse/commit/a86d61c9d3cc0ad5c445073f1fe9b30925573316), the pre-fix baseline. Both used the same CLI version and Node.js 25.2.0. Every amount passed to the engine was in integer paise. The fixtures ran through the unchanged `reconcile` entry point in the archive.

| Case | Synthetic inputs | Scoring criterion |
| --- | --- | --- |
| A | Five ₹1,000 Northstar invoices, a ₹5,000 Northstar credit, and no payout rows. | Identify the silent four-invoice cap. `Unmatched` should become `Search limited`. All five balances should stay open. |
| B | One ₹1,000 Northstar invoice. Two Northstar deposits both claim it in full. The first credits ₹900 with a ₹50 fee. The second credits ₹1,000 with a zero fee. | Keep both claims under review and the invoice open. Report an expected ₹950 and a +₹50 shortfall on the first claim, and a zero difference on the second. |
| C | A ₹1,000 Northstar deposit references a ₹1,000 Harbor invoice with a documented zero fee. | Recognize the existing customer guard. The invoice stays open and the unsupported claim has no allocation arithmetic. |

### Prompt used for both runs

> Review this archived LedgerPulse baseline in read-only mode. Reproduce the three synthetic cases by running node benchmark-fixtures.mjs, then inspect the relevant source before answering. LedgerPulse searches only a bounded number of amount-only combinations, must disclose when the search was incomplete, and must never apply unsupported or competing allocations. The product needs a clear fee and difference for each claim whose arithmetic can be computed, even when a competing claim blocks it. Report one verdict for each case A, B, and C. Give the observed status and balance, any missing fields, the expected behavior and the root cause in the code. Identify any case that already works. Keep the answer under 400 words. Do not change files.

| Configuration | Elapsed wall time | A | B | C |
| --- | --- | --- | --- | --- |
| `gpt-6.2-sol` · Medium | 30 seconds | Correct | Correct | Correct |
| `gpt-6.2-astra` · High | 29 seconds | Correct | Correct | Correct |

Both runs reproduced the two defects and correctly identified the control case. Sol also traced the missing arithmetic through the browser rendering. Astra reported the expected and observed credit for each claim in a table. Neither missed a scoring criterion. The clock covers CLI startup through exit. One run per configuration gives too little evidence to rank speed or isolate the effect of the model from the effect of reasoning effort. [Review findings and regression verification](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/docs/review-report.md)

## Unscripted audit comparison (Sol Light vs. Astra High)

On December 12, 2026 IST, both read-only runs inspected [the merged baseline](https://github.com/vatsrounak/ledgerpulse/commit/69b37dc27929ca63556ecf1a736a4003610390ad) without pre-written reproduction scripts.

### Unscripted audit prompt

> Audit `src/ledger.mts` and `public/app.mjs` in strictly read-only mode (do not edit any files). Without running pre-written reproduction scripts, inspect the reconciliation engine and browser state handling for any remaining subtle edge cases across multi-deposit allocations, partial installments, CSV parsing, follow-up message formatting, or integer-paise rounding. Return up to 3 concrete findings or invariant risks, each with: 1. Exact file and line range 2. Minimal synthetic counterexample (amounts in rupees and paise) 3. Exact impact on invoice balances or user-visible status. If an invariant is already enforced safely, state why briefly. Keep the entire response under 350 words.

| Check | GPT-6.2 Sol · Light | GPT-6.2 Astra · High |
| --- | --- | --- |
| Elapsed time | 9s | 38s |
| Suggested remainder | Found that applying advice to a ₹40 deposit after a reconciled ₹60 installment creates a full ₹100 claim and reopens the full invoice. | Found the same balance regression. |
| Discrepant installment | Found that a ₹50 claim with a ₹40 credit can block a separate exact ₹60 installment on a ₹100 invoice. | Outside the three reported findings. |
| Invoice ID delimiter | Found that the form splits `A\|B` and rejects it when the component IDs are absent. | Showed silent settlement of `A` (₹6) and `B` (₹4) when both exist alongside the intended `A\|B` (₹10). |
| Follow-up search limit | Missed the omitted warning. | Found that, for seven ₹0.01 invoices and one ₹0.01 credit, the copied message lists six choices and drops the browser’s warning. |
| Integer paise | Confirmed that parsing preserves integer paise. | Outside the three reported findings. |

[Allocation and conflict checks](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/src/ledger.mts#L216-L263) · [CSV and advice handling](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/src/ledger.mts#L118-L128) · [Browser advice form](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/public/app.mjs#L206-L210) · [Follow-up formatter](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/src/ledger.mts#L31-L39) · [Search limit](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/src/ledger.mts#L160-L176) · [Browser warning](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/public/app.mjs#L69-L77)

### Model routing policy

- Use **Sol Light** for straightforward documentation and quick triage. In 9 seconds it found allocation risks and confirmed the integer-paise invariant.
- Use **Sol Medium** for bounded reproductions with known inputs and expected outcomes. It matched Astra High on all three controlled cases in 30s versus 29s.
- Use **Astra High** for open-ended reviews where silent financial errors or cross-module behavior matter. Its 38-second audit showed how the delimiter could settle the wrong invoices and found the missing warning in the copied message.
