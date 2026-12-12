# LedgerPulse Codex evidence pack

LedgerPulse helps freelancers decide which invoices they can mark paid and see the evidence behind each decision.

## Pack contents

All eight lifecycle stages, commit-pinned proofs, CI runs, and linked stage reports are indexed in **this file (`EVIDENCE.md`)**:

- **This file (`EVIDENCE.md`)** — Full 8-stage index (Understand → Automate), live verification results, and PR/Actions links.
- **[docs/model-discipline-benchmark.md](docs/model-discipline-benchmark.md)** — Stage-by-stage model & reasoning-effort log plus both controlled and unscripted A/B benchmarks.
- **[AGENTS.md](AGENTS.md)** — Repository instructions and development checks that guided Codex across sessions.
- **`docs/` stage reports** — [Payout research](docs/understand-payout-research.md), [reconciliation plan](docs/reconciliation-plan.md), [test report](docs/test-report.md), and [review report](docs/review-report.md).

## How we used Codex

| Stage | What Codex did | Verifiable outcome |
| --- | --- | --- |
| Understand | Compared payout documentation with three published accounts, checked two synthetic examples in integer paise, and related the findings to the entrant’s billing experience and informal freelancer feedback. | A ₹20,000 credit can fit two invoice pairs. The records also show when a documented fee leaves a difference to investigate. [Worked examples](https://github.com/vatsrounak/ledgerpulse/blob/d36deec856cdc4327fe5ce1f27f9130ab7b64a3a/docs/understand-payout-research.md) |
| Plan | Inspected the prototype and turned the entrant’s browser-first decision into reconciliation rules and acceptance checks. | The plan defines when LedgerPulse can mark an invoice paid and when it keeps the balance open. [Approved plan](https://github.com/vatsrounak/ledgerpulse/blob/f5e29dd3ebd7a6741662635fbf247818f88abfdb/docs/reconciliation-plan.md) |
| Build | Ported the prototype’s reconciliation logic to a shared TypeScript engine and connected it to the browser workflow. | The engine keeps amount-only matches open. Payment advice supplies invoice references, which the engine checks before settlement. [Shared engine](https://github.com/vatsrounak/ledgerpulse/blob/6b9158f527e20a0287f5bc90b879c9b3a842f2da/src/ledger.mts) |
| Test | Verified the clean build and browser workflow, then tested the follow-up messages and clipboard fallback. | The initial run passed 12 tests. The expanded suite passed 22 tests, including four audit regressions. Follow-up copying passed at desktop and mobile widths. [Initial test report](https://github.com/vatsrounak/ledgerpulse/blob/0ba52c88bdb68e9bacfd1b1e185ba28f62089104/docs/test-report.md) · [22-test suite](https://github.com/vatsrounak/ledgerpulse/blob/8d4c3af0eb90c6d8e97cc4a6d07ef20acd0db7f2/test/ledger.test.mjs) |
| Review | Read the allocation and browser code, reproduced two gaps with synthetic CSVs, then added regressions and reran the browser workflow. | A capped search shows its limit. The audit led to fixes for ambiguous invoice IDs, incomplete follow-up lists, and two installment cases. [Installment fixes](https://github.com/vatsrounak/ledgerpulse/pull/3) · [Invoice ID and follow-up fixes](https://github.com/vatsrounak/ledgerpulse/pull/2) · [Initial findings and verification](https://github.com/vatsrounak/ledgerpulse/blob/3eef644e3f32aaee81b26312fc7a3dbc58236d19/docs/review-report.md) |
| Document | Rewrote the judge walkthrough around the current controls and followed it from a clean build at desktop and mobile widths. | A judge can repeat the payment advice, inspect the shortfall, and import the supplied CSVs to export the same report. [Verified walkthrough](https://github.com/vatsrounak/ledgerpulse/blob/3c8532cbc4f0fab9986f90cc79e15ce73653f069/README.md#judge-quick-check) |
| Ship | Configured GitHub Pages, deployed the approved commit, and verified the public workbench in fresh browser contexts. | The demo opens signed out at desktop and mobile widths. Payment advice, including the suggested installment remainder, CSV imports, and JSON export work on the deployed build. [Live demo](https://vatsrounak.github.io/ledgerpulse/) · [Deployment run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48983667216) |
| Automate | Added and exercised a GitHub Actions verification matrix for Node.js 22 and 24. | All 22 tests passed on both Node versions on PR #3 and the merge push to main. [Workflow](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/.github/workflows/verify.yml) · [PR #3 Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48983135101) · [Main Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48983667247) |

**Lifecycle progress.** All 8 stages have linked, publicly verified evidence.

**Verified model usage.** Sol Medium and Astra High both scored 3/3 on the bounded Review reproduction (30s vs. 29s), while Astra High traced silent wrong-invoice settlement and caught a missing copied-message warning in the unscripted audit with Sol Light (38s vs. 9s). Use Sol Light for prose and quick triage, Sol Medium for bounded reproductions, and Astra High for open-ended financial and cross-module audits. [Model record and benchmark](docs/model-discipline-benchmark.md)

## Codex models and reasoning effort used

We used higher reasoning effort for decisions that could change which invoices appear paid, and lighter settings for repeatable work with clear outputs. [OpenAI model and effort guidance](https://learn.chatgpt.com/docs/models)

| Stage | Model used | Reasoning effort | How we used it |
| --- | --- | --- | --- |
| Understand | GPT-6.2 Sol | Medium | Traced invoices, payout reports, and bank credits to see which source establishes the allocation or explains a difference. |
| Plan | GPT-6.2 Astra | High | Worked through the tradeoffs between showing useful match suggestions and requiring stronger evidence to mark an invoice paid. |
| Build | GPT-6.2 Sol | Medium | Ported the parser and matcher to TypeScript and connected the shared engine to the browser against concrete acceptance cases. |
| Test | GPT-6.2 Sol | Medium | Implemented and ran checks for keyboard use, CSV recovery, and report parity. Used GPT-6.2 Astra High to design financial invariants across multiple deposits. |
| Review | GPT-6.2 Astra | High | Traced overlapping claims across payouts, bank credits, and invoice balances. Used GPT-6.2 Sol Medium to reproduce findings against fixed inputs. |
| Document | GPT-6.2 Sol | Light | Turned setup commands, CSV field definitions, and the judge walkthrough into concise instructions. |
| Ship | GPT-6.2 Sol | Medium | Prepared the deployment and checked the release candidate against the signed-out sample and export workflow. |
| Automate | GPT-6.2 Sol | Medium | Set up dependency installation, typechecking, tests, the build, and the browser module syntax check in CI. Verified passing Node.js 22 and 24 jobs on both the pull request and the push to main. |

## Understand

### December 2, 2026

**Goal.** Follow a payout from invoices to the bank statement and identify what the freelancer still needs to know. The check is whether the records can establish the invoices involved, the documented deduction, and any remaining uncertainty.

**Codex contribution.** Reviewed Stripe and Razorpay payout records and Zoho Books guidance about payments spanning multiple invoices. Codex used a short Python calculation in integer paise to check both synthetic cases.

**What we found.** In the first case, invoices total ₹20,000 and a documented ₹400 fee leaves ₹19,600 expected. The matching bank credit shows ₹19,500, leaving ₹100 unexplained. In the second case, a ₹20,000 lump payment fits either of two invoice pairs. A payment reference that names the invoices resolves the allocation. [Worked examples and source records](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/docs/understand-payout-research.md)

**Problem statement.** Freelancers and small business owners need to connect a bank credit to the invoices it covers, see which deductions are documented, and tell which amounts or allocations still need follow-up.

**Public validation.** The entrant chose public examples for this pass. Codex compared a small-business case study and two first-person forum posts. The catering owner reported calling the payer to learn which invoices a deposit covered. A forum poster described two possible allocations for one credit. A QuickBooks user could see imported fees but had trouble connecting them to the bank match. This supports taking the question “Which invoice can I safely mark paid?” into Plan as the first decision to test. Formal measurements of how often these problems occur remain open. [Published accounts and source links](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/docs/understand-payout-research.md#public-accounts-from-people-doing-the-work)

**Practitioner and community context.** The entrant’s own freelance and contract billing work and responses in an informal discussion with freelancers on X pointed to two recurring problems in Indian and cross-border billing. Bank credits can arrive short because of gateway fees, FX or intermediary deductions, or Indian tax deducted at source (TDS), and lump-sum NEFT or IMPS transfers and batched payouts can arrive with corporate accounts-payable descriptions that omit invoice references. Respondents described checking open invoices in spreadsheets first, then messaging clients on WhatsApp or email to confirm the allocation, leaving unclarified credits as unapplied cash. LedgerPulse keeps invoices open until evidence supports payment, shows documented deductions separately from unexplained shortfalls, and generates a one-click plain-text follow-up for the client.

## Plan

### December 3, 2026

**Decision.** The entrant chose a browser-first release with in-app entry of customer payment advice. The same typed engine will run in the browser and automated tests. The first release defers a CLI so the judge can complete the entire workflow on the browser surface.

**Codex contribution.** Codex inspected the prototype and its tests, surfaced the release and confirmation choices, and turned the two Understand cases into specific acceptance checks and ordered build steps. [Approved scope and acceptance checks](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/docs/reconciliation-plan.md)

## Build

### December 3, 2026

**What was built.** One TypeScript engine powers the browser and automated tests. The browser starts with a ₹20,000 transfer and two possible allocations. Applying synthetic advice `ADVICE-112` marks `INV-104` and `INV-112` paid and leaves `INV-108` open at ₹8,000. The two payout scenarios show the ₹400 fee with either a zero difference or a separate ₹100 shortfall. [Shared engine](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/src/ledger.mts)

**Verification.** Twelve tests passed after typechecking. Codex exercised the local browser using keyboard confirmation, checked the downloaded JSON against the visible invoice balances, and verified that a rejected CSV import preserved the workspace. A corrected import and reviewer-entered advice then reconciled. [Regression cases](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/test/ledger.test.mjs) · [Browser workflow](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/public/app.mjs)

**Codex contribution.** Codex reused the prototype’s parser, matching logic, and browser layout, then separated the fee record from the allocation source and tested missing, conflicting, and provisional evidence.

**December 12 follow-up.** Codex added a pure plain-text message builder and a clipboard action on ambiguous and discrepant deposit cards. The workbench uses the existing paise values and shows the draft in a local text field if clipboard access is blocked. [Implementation PR](https://github.com/vatsrounak/ledgerpulse/pull/1)

## Test

### December 4, 2026

**Verification.** A clean archive of `6b9158f` installed, typechecked, passed all 12 tests, and built successfully. In a fresh browser, keyboard confirmation of `ADVICE-112` paid only `INV-104` and `INV-112`. The downloaded JSON matched the visible balances. An invalid CSV preserved the existing decision, a corrected import accepted manual advice, and the shortfall scenario displayed the ₹400 fee separately from the ₹100 difference. [Reproduction steps and observed results](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/docs/test-report.md)

**Codex contribution.** Codex ran the checks in a clean environment, exercised the browser controls, and compared the downloaded data with the screen. The browser walkthrough used synthetic records without an independent participant.

### Follow-up message checks

On December 12, 2026, Codex tested plain-text client messages for ambiguous transfers and payout discrepancies. All 18 tests passed, including cases for candidate pairs, a documented ₹400 fee and ₹100 shortfall, an overpayment without a fee record, and a matched deposit. Fresh Chrome contexts at 1440px and 375px copied both demo messages with zero console errors and only same-origin requests. When clipboard access was blocked, the full text was selected for manual copy. [Screenshot](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/docs/demo-preview.png) · [Regression tests](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/test/ledger.test.mjs)

## Review

### December 6, 2026

**Scope and disposition.** Codex reviewed the approved reconciliation rules against the TypeScript engine and browser. It found two gaps after the original 12 tests passed. A deposit needing five invoices incorrectly appeared unmatched, and an overlapping claim hid amounts needed to explain a shortfall. Two regressions now verify that the search discloses its limit and a blocked allocation keeps its arithmetic visible without changing invoice balances.

**Observed result.** All 14 tests and the build passed on Node.js 22 and 24. A fresh browser verified both fixes, the existing sample workflow, the JSON amounts, CSV recovery, and documented installments. [Findings, synthetic inputs, and reproduction steps](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/docs/review-report.md)

The December 12 unscripted audit found that an invoice ID containing a pipe could settle the wrong invoices and that a copied follow-up could omit the candidate search limit. [PR #2](https://github.com/vatsrounak/ledgerpulse/pull/2) closed both findings. Invoice CSV import now rejects the reserved delimiter and preserves the active workspace. A capped search now carries its warning into the copied message. [Audit comparison](docs/model-discipline-benchmark.md#unscripted-audit-comparison-sol-light-vs-astra-high)

**Regression verification.** All 20 tests passed. The new cases cover a literal `A|B` ID alongside `A` and `B`, and a one-paisa deposit matching seven one-paisa invoices. Fresh signed-out Chrome contexts at 1440px and 375px exercised both fixes on the deployed workbench and repeated the payment advice and payout shortfall flows. Both recorded zero console errors and only same-origin GETs. [Regression tests](https://github.com/vatsrounak/ledgerpulse/blob/8d9616544e950c1a65033d50390634dba3269ddc/test/ledger.test.mjs) · [PR Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48982620477) · [Main Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48982680083)

**Installment follow-up.** Codex reproduced the two remaining audit findings before fixing them. On a ₹100 invoice, recording advice for the suggested ₹40 remainder now preserves the earlier ₹60 reconciliation and closes the invoice. A separate ₹50 installment with a ₹2 documented fee and a ₹40 credit stays marked **Difference found** with an ₹8 shortfall. The exact ₹60 installment remains reconciled and the invoice stays open for ₹40. Competing exact claims that exceed the balance still require review. [Engine](https://github.com/vatsrounak/ledgerpulse/blob/8d4c3af0eb90c6d8e97cc4a6d07ef20acd0db7f2/src/ledger.mts) · [Regression tests](https://github.com/vatsrounak/ledgerpulse/blob/8d4c3af0eb90c6d8e97cc4a6d07ef20acd0db7f2/test/ledger.test.mjs)

**Observed result.** All 22 tests passed after a clean install. Typechecking, the build, and the browser module syntax check also passed. Fresh local Chrome contexts at 1440px and 375px imported both synthetic cases, confirmed the remainder through the payment advice form, and checked the visible statuses and exported JSON. Both recorded zero console errors and only same-origin GETs.

## Document

### December 6, 2026

**Codex contribution.** Replaced the prototype walkthrough with the current controls and verified the README commands in clean source archives with the Review changes applied. `npm ci`, typechecking, all 14 tests, and the build passed on Node.js 22 and 24. The preview served the browser workbench from the Node.js 22 archive.

**Observed result.** The updated steps worked in fresh browser contexts at 1440px and 375px. `ADVICE-112` paid the two named invoices and left `INV-108` open at ₹8,000. Codex inspected the payout shortfall, downloaded the three templates, verified that a conflicting ID preserved the previous report, then reimported the templates and checked the exported paise amounts. [Judge instructions](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/README.md#judge-quick-check)

**Repository guidance in action.** The instruction to preserve invoice balances for unsupported allocations shaped the Review regression for two competing claims. Both deposits stayed under review and both invoice balances stayed open while the documented fee and discrepancy remained visible. [Repository instructions](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/AGENTS.md#development-checks) · [Regression check](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/test/ledger.test.mjs)

**Demo walkthrough.** Codex scripted the 90-second walkthrough capture against the live deployment and assembled local Kokoro-82M (`af_heart`) narration. [Demo video](https://youtu.be/4XRgIugi4ao)

## Ship

### December 12, 2026

**Deployment.** GitHub Actions built and deployed [merge commit `69b37dc27929ca63556ecf1a736a4003610390ad`](https://github.com/vatsrounak/ledgerpulse/commit/69b37dc27929ca63556ecf1a736a4003610390ad) from `main`. Both the build and deploy jobs passed. [Publish demo run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48978374367)

**Signed-out verification.** Fresh Chrome contexts at 1440px and 375px copied both the ambiguous-transfer and shortfall follow-up messages. `ADVICE-112` paid `INV-104` and `INV-112` and left `INV-108` open at ₹8,000. The shortfall message kept the ₹400 documented fee separate from the ₹100 shortfall. A conflicting invoice ID preserved the workspace, and retrying with the three downloaded templates reconciled the ₹19,600 deposit. Downloaded JSON confirmed the advice source, fee, and invoice balances in integer paise. Both widths recorded zero console errors and only same-origin GET requests. [Live demo](https://vatsrounak.github.io/ledgerpulse/)

**Audit fix deployment.** The [PR #2 merge commit](https://github.com/vatsrounak/ledgerpulse/commit/8d9616544e950c1a65033d50390634dba3269ddc) built and deployed successfully. Signed-out browser checks at both widths confirmed the reserved-delimiter rejection and the clipboard warning on the live workbench. [Publish demo run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48982680098)

**Installment fix deployment.** GitHub Pages built and deployed the [PR #3 merge commit](https://github.com/vatsrounak/ledgerpulse/commit/81b16a9df3f42dcaed9060a195cf2f2026040293). Fresh signed-out Chrome contexts at 1440px and 375px confirmed that payment advice closed the ₹40 remainder while preserving the earlier ₹60 reconciliation. Both contexts also verified that a discrepant installment left the exact payment intact, that the JSON report matched the visible balances in integer paise, and that the browser made only same-origin GETs with zero console errors. [Live demo](https://vatsrounak.github.io/ledgerpulse/) · [Publish demo run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48983667216)

## Automate

### December 12, 2026

**Trigger and checks.** The [Verify workflow](https://github.com/vatsrounak/ledgerpulse/blob/69b37dc27929ca63556ecf1a736a4003610390ad/.github/workflows/verify.yml) runs on pull requests and pushes to `main`. Each Node.js 22 and 24 job runs `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and `node --check dist/app.mjs`.

**Observed result.** Both matrix jobs passed on [PR #1](https://github.com/vatsrounak/ledgerpulse/pull/1) and again when merge commit `69b37dc27929ca63556ecf1a736a4003610390ad` reached `main`. All 18 tests also passed in the local submission check. [PR Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48974029427) · [Main Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48978374391)

**Audit fix verification.** Both Node.js 22 and 24 passed on PR #2 and again on the merge commit. Each job ran the 20-test suite. [PR Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48982620477) · [Main Verify](https://github.com/vatsrounak/ledgerpulse/actions/runs/48982680083)

**Installment fix verification.** All 22 tests passed on Node.js 22 and 24 in both the [PR #3 Verify run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48983135101) and the [main Verify run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48983667247) for [PR #3](https://github.com/vatsrounak/ledgerpulse/pull/3). The Pages build and deployment also passed for the merge commit. [Publish demo run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48983667216)
