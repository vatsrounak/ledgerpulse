# LedgerPulse Codex evidence pack

LedgerPulse helps freelancers decide which invoices they can mark paid and see the evidence behind each decision.

## How we used Codex

| Stage | What Codex did | What a judge can verify |
| --- | --- | --- |
| Understand | Compared payout documentation with three published accounts and checked two synthetic examples in integer paise. | A ₹20,000 credit can fit two invoice pairs. The records also show when a documented fee leaves a difference to investigate. [Worked examples](https://github.com/vatsrounak/ledgerpulse/blob/d36deec856cdc4327fe5ce1f27f9130ab7b64a3a/docs/understand-payout-research.md) |
| Plan | Inspected the prototype and turned the entrant’s browser-first decision into reconciliation rules and acceptance checks. | The plan defines when LedgerPulse can mark an invoice paid and when it keeps the balance open. [Approved plan](https://github.com/vatsrounak/ledgerpulse/blob/f5e29dd3ebd7a6741662635fbf247818f88abfdb/docs/reconciliation-plan.md) |
| Build | Ported the prototype’s reconciliation logic to a shared TypeScript engine and connected it to the browser workflow. | The engine keeps amount-only matches open. Payment advice identifies exactly which invoices it can settle. [Shared engine](https://github.com/vatsrounak/ledgerpulse/blob/6b9158f527e20a0287f5bc90b879c9b3a842f2da/src/ledger.mts) |
| Test | Verified the clean build and browser workflow, then tested the follow-up messages and clipboard fallback. | The initial run passed 12 tests. The expanded suite passed 18 tests, and both follow-up examples copied at desktop and mobile widths. [Initial test report](https://github.com/vatsrounak/ledgerpulse/blob/0ba52c88bdb68e9bacfd1b1e185ba28f62089104/docs/test-report.md) · [Follow-up checks](#follow-up-message-checks) |
| Review | Read the allocation and browser code, reproduced two gaps with synthetic CSVs, then added regressions and reran the browser workflow. | A capped search shows its limit. A conflicting claim keeps the invoice open while showing its fee and difference in the browser and JSON. [Findings and verification](https://github.com/vatsrounak/ledgerpulse/blob/3eef644e3f32aaee81b26312fc7a3dbc58236d19/docs/review-report.md) |
| Document | Rewrote the judge walkthrough around the current controls and followed it from a clean build at desktop and mobile widths. | A judge can repeat the payment advice, inspect the shortfall, and import the supplied CSVs to export the same report. [Verified walkthrough](https://github.com/vatsrounak/ledgerpulse/blob/3c8532cbc4f0fab9986f90cc79e15ce73653f069/README.md#judge-quick-check) |
| Ship | Configured GitHub Pages, deployed the approved commit, and verified the public workbench in fresh browser contexts. | The demo opens signed out at desktop and mobile widths. Payment advice, CSV recovery, and JSON export work on the deployed build. [Live demo](https://vatsrounak.github.io/ledgerpulse/) · [Deployment run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48824061214) |
| Automate | Added and exercised a GitHub Actions verification matrix for Node.js 22 and 24. | Both jobs passed after the follow-up pull request opened. [Verify run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48973816095) |

**Lifecycle progress.** All eight stages have linked evidence.

**Verified model usage.** The same three Review cases went to Sol Medium and Astra High in separate read-only archives. Both found the two regressions and correctly identified the cross-customer control. [Model record and benchmark](docs/model-discipline-benchmark.md)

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
| Automate | GPT-6.2 Sol | Medium | Set up the typecheck, tests, and build for the CI trigger and checked the pull-request run. |

## Understand

### December 2, 2026

**Goal.** Follow a payout from invoices to the bank statement and identify what the freelancer still needs to know. The check is whether the records can establish the invoices involved, the documented deduction, and any remaining uncertainty.

**Codex contribution.** Reviewed Stripe and Razorpay payout records and Zoho Books guidance about payments spanning multiple invoices. Codex used a short Python calculation in integer paise to check both synthetic cases.

**What we found.** In the first case, invoices total ₹20,000 and a documented ₹400 fee leaves ₹19,600 expected. The matching bank credit shows ₹19,500, leaving ₹100 unexplained. In the second case, a ₹20,000 lump payment fits either of two invoice pairs. A payment reference that names the invoices resolves the allocation. [Worked examples and source records](docs/understand-payout-research.md)

**Problem statement.** Freelancers and small business owners need to connect a bank credit to the invoices it covers, see which deductions are documented, and tell which amounts or allocations still need follow-up.

**Public validation.** The entrant chose public examples for this pass. Codex compared a small-business case study and two first-person forum posts. The catering owner reported calling the payer to learn which invoices a deposit covered. A forum poster described two possible allocations for one credit. A QuickBooks user could see imported fees but had trouble connecting them to the bank match. This supports taking the question “Which invoice can I safely mark paid?” into Plan as the first decision to test. Direct interviews and measurements of frequency remain open. [Published accounts and source links](docs/understand-payout-research.md#public-accounts-from-people-doing-the-work)

## Plan

### December 3, 2026

**Decision.** The entrant chose a browser-first release with in-app entry of customer payment advice. The same typed engine will run in the browser and automated tests. The first release defers a CLI so the judge can complete the entire workflow on the browser surface.

**Codex contribution.** Codex inspected the prototype and its tests, surfaced the release and confirmation choices, and turned the two Understand cases into specific acceptance checks and ordered build steps. [Approved scope and acceptance checks](docs/reconciliation-plan.md)

## Build

### December 3, 2026

**What was built.** One TypeScript engine powers the browser and automated tests. The browser starts with a ₹20,000 transfer and two possible allocations. Applying synthetic advice `ADVICE-112` marks `INV-104` and `INV-112` paid and leaves `INV-108` open at ₹8,000. The two payout scenarios show the ₹400 fee with either a zero difference or a separate ₹100 shortfall. [Shared engine](src/ledger.mts)

**Verification.** Twelve tests passed after typechecking. Codex exercised the local browser using keyboard confirmation, checked the downloaded JSON against the visible invoice balances, and verified that a rejected CSV import preserved the workspace. A corrected import and reviewer-entered advice then reconciled. [Regression cases](test/ledger.test.mjs) · [Browser workflow](public/app.mjs)

**Codex contribution.** Codex reused the prototype’s parser, matching logic, and browser layout, then separated the fee record from the allocation source and tested missing, conflicting, and provisional evidence.

**December 12 follow-up.** Codex added a pure plain-text message builder and a clipboard action on ambiguous and discrepant deposit cards. The workbench uses the existing paise values and shows the draft in a local text field if clipboard access is blocked. [Implementation PR](https://github.com/vatsrounak/ledgerpulse/pull/1)

## Test

### December 4, 2026

**Verification.** A clean archive of `6b9158f` installed, typechecked, passed all 12 tests, and built successfully. In a fresh browser, keyboard confirmation of `ADVICE-112` paid only `INV-104` and `INV-112`. The downloaded JSON matched the visible balances. An invalid CSV preserved the existing decision, a corrected import accepted manual advice, and the shortfall scenario displayed the ₹400 fee separately from the ₹100 difference. [Reproduction steps and observed results](docs/test-report.md)

**Codex contribution.** Codex ran the checks in a clean environment, exercised the browser controls, and compared the downloaded data with the screen. The browser walkthrough used synthetic records without an independent participant.

### Follow-up message checks

On December 12, 2026, Codex tested plain-text client messages for ambiguous transfers and payout discrepancies. All 18 tests passed, including cases for candidate pairs, a documented ₹400 fee and ₹100 shortfall, an overpayment without a fee record, and a matched deposit. Fresh Chrome contexts at 1440px and 375px copied both demo messages with zero console errors and only same-origin requests. When clipboard access was blocked, the full text was selected for manual copy. [Screenshot](docs/demo-preview.png) · [Regression tests](test/ledger.test.mjs)

## Review

### December 6, 2026

**Scope and disposition.** Codex reviewed the approved reconciliation rules against the TypeScript engine and browser. It found two gaps after the original 12 tests passed. A deposit needing five invoices incorrectly appeared unmatched, and an overlapping claim hid amounts needed to explain a shortfall. Two regressions now verify that the search discloses its limit and a blocked allocation keeps its arithmetic visible without changing invoice balances.

**Observed result.** All 14 tests and the build passed on Node.js 22 and 24. A fresh browser verified both fixes, the existing sample workflow, the JSON amounts, CSV recovery, and documented installments. [Findings, synthetic inputs, and reproduction steps](docs/review-report.md)

## Document

### December 6, 2026

**Codex contribution.** Replaced the prototype walkthrough with the current controls and verified the README commands in clean source archives with the Review changes applied. `npm ci`, typechecking, all 14 tests, and the build passed on Node.js 22 and 24. The preview served the browser workbench from the Node.js 22 archive.

**Observed result.** The updated steps worked in fresh browser contexts at 1440px and 375px. `ADVICE-112` paid the two named invoices and left `INV-108` open at ₹8,000. Codex inspected the payout shortfall, downloaded the three templates, verified that a conflicting ID preserved the previous report, then reimported the templates and checked the exported paise amounts. [Judge instructions](README.md#judge-quick-check)

**Repository guidance in action.** The instruction to preserve invoice balances for unsupported allocations shaped the Review regression for two competing claims. Both deposits stayed under review and both invoice balances stayed open while the documented fee and discrepancy remained visible. [Repository instructions](AGENTS.md#development-checks) · [Regression check](test/ledger.test.mjs)

## Ship

### December 11, 2026

**Deployment.** Codex enabled GitHub Pages to publish through GitHub Actions and pushed the approved release commit `4f77ce504950db447c3082b29714a08dec7b5cce` to `main`. The push triggered **Publish demo**. Dependency installation, typechecking, tests, the static build, and deployment all succeeded. [Deployment run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48824061214)

**Signed-out verification.** Fresh Chrome contexts at 1440px and 375px loaded the live demo. `ADVICE-112` paid `INV-104` and `INV-112` and left `INV-108` open at ₹8,000. The shortfall sample showed the documented ₹400 fee and ₹100 shortfall. An invalid CSV preserved the previous report. The three supplied templates then imported successfully, and the downloaded JSON matched the reconciled balances. Both browser runs recorded zero errors and only same-origin GET requests. On December 12, all six served assets matched the clean Node.js 24 build byte for byte. [Live demo](https://vatsrounak.github.io/ledgerpulse/)

## Automate

### December 12, 2026

**Trigger and result.** Opening the follow-up pull request triggered **Verify** for commit `77ed61b459ae738ebdf5bbc7117cca5e81d050b4`. Both the Node.js 22 job and the Node.js 24 job passed dependency installation, typechecking, tests, the static build, and the built browser module syntax check. The same workflow is configured to run on pushes to `main`. [Pull request](https://github.com/vatsrounak/ledgerpulse/pull/1) · [Passing Verify run](https://github.com/vatsrounak/ledgerpulse/actions/runs/48973816095)
