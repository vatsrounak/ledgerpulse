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
| Review benchmark | GPT-6.2 Sol · Medium and GPT-6.2 Astra · High | Ran the two isolated reproductions below. |
| Document | GPT-6.2 Sol · Light | Turned setup commands, CSV field definitions, and the judge walkthrough into concise instructions and verified the documented steps. |
| Ship | GPT-6.2 Sol · Medium | Prepared the Pages deployment and checked payment advice, CSV recovery, and report export on the signed-out live app. |
| Automate | GPT-6.2 Sol · Medium | Set up the typecheck, tests, and build for the CI workflow and checked the successful pull-request run on Node.js 22 and 24. [Verify run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48973816095) |

The [evidence pack](../EVIDENCE.md#codex-models-and-reasoning-effort-used) records the models and effort used across the project. The CLI run headers verify both benchmark configurations.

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

Both runs reproduced the two defects and correctly identified the control case. Sol also traced the missing arithmetic through the browser rendering. Astra reported the expected and observed credit for each claim in a table. Neither missed a scoring criterion. The clock covers CLI startup through exit. One run per configuration gives too little evidence to rank speed or isolate the effect of the model from the effect of reasoning effort. [Review findings and regression verification](review-report.md)

For a bounded task with known inputs and a concrete output to verify, start with Sol Medium. Use Astra High when the rule itself is uncertain or when a finding spans several deposits, sources, and balance changes without a confirmed reproduction. The matching verdicts and similar turnaround support using the lower-effort configuration for this particular reproduction. Use Sol Light for straightforward prose work when it runs in its own session.
