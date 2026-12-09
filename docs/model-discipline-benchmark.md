# LedgerPulse Codex model and effort record

## Verified usage

This record lists configurations for the repository work and benchmark runs named below. The [evidence pack](../EVIDENCE.md#codex-models-and-reasoning-effort-used) summarizes model and effort use across the project.

| Stage | Verified configuration | Work verified |
| --- | --- | --- |
| Understand | GPT-6.2 Sol · High | Traced payout records and checked synthetic money examples. |
| Plan | GPT-6.2 Sol · High | Reviewed the prototype and defined allocation rules and release checks. |
| Build | GPT-6.2 Sol · High | Ported the engine to TypeScript and integrated the browser workflow. |
| Test | GPT-6.2 Sol · High | Ran clean-build and browser acceptance checks. |
| Review | GPT-6.2 Sol · High | Reproduced, fixed, and verified the search-limit and shortfall findings. |
| Review benchmark | GPT-6.2 Sol · Medium and GPT-6.2 Astra · High | Ran the two isolated reproductions below. |
| Document | GPT-6.2 Sol · High | Updated the judge walkthrough and checked the documented setup and browser steps. |
| Ship | GPT-6.2 Sol · High | Prepared the Pages workflow and exercised the release candidate locally. Public verification is pending. |
| Automate | GPT-6.2 Sol · High | Prepared the verification workflow and ran its command matrix locally. A triggered GitHub Actions run is pending. |

The stage settings were verified from Codex session metadata. The benchmark settings were verified from the CLI's run headers. The rows cover specific work evidenced in this repository. Other historical sessions with unverified settings are **Unknown**.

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
