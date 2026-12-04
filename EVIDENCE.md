# LedgerPulse Codex evidence pack

LedgerPulse helps freelancers decide which invoices they can mark paid and see the evidence behind each decision.

## How we used Codex

| Stage | What Codex did | What a judge can verify |
| --- | --- | --- |
| Understand | Compared payout documentation with three published accounts and checked two synthetic examples in integer paise. | A ₹20,000 credit can fit two invoice pairs. The records also show when a documented fee leaves a difference to investigate. [Worked examples](docs/understand-payout-research.md) |
| Plan | Inspected the prototype and turned the entrant’s browser-first decision into reconciliation rules and acceptance checks. | The plan defines when LedgerPulse can mark an invoice paid and when it keeps the balance open. [Approved plan](docs/reconciliation-plan.md) |
| Build | Ported the prototype’s reconciliation logic to a shared TypeScript engine and connected it to the browser workflow. | The engine keeps amount-only matches open. Payment advice identifies exactly which invoices it can settle. [Shared engine](src/ledger.mts) · [Browser workflow](public/app.mjs) |
| Test | Ran the build from a clean archive, used the browser controls, and compared the downloaded JSON with the displayed balances. | All 12 tests passed. A judge can repeat the advice, CSV recovery, and report checks. [Test report](docs/test-report.md) |

**Lifecycle progress.** The four stages above have linked evidence. Review, Document, Ship, and Automate remain open.

## Codex Configurations Used for Each Stage

These configurations were used as per my understanding of what each stage required to achieve the goals set for them. The linked evidence above shows what Codex helped deliver.

| Stage | Model Used | Reasoning effort | Why it fits LedgerPulse |
| --- | --- | --- | --- |
| Understand | GPT-6.2 Sol | Medium | Trace invoices, payout reports, and bank credits together to see which source establishes the allocation or explains a difference. |
| Plan | GPT-6.2 Astra | High | Work through tradeoffs between useful match suggestions and the stricter evidence required to mark an invoice paid. |
| Build | GPT-6.2 Sol | Medium | Port the parser and matcher to TypeScript, then wire the shared engine into the browser against concrete acceptance cases. |
| Test | GPT-6.2 Sol | Medium | Reproduce the clean build, exercise keyboard and CSV recovery paths, and compare the JSON report with the displayed invoice balances. |
| Review | GPT-6.2 Astra | High | Challenge assumptions across deposits and sources. Look for overlapping claims, partial payments, and inconsistent records that could mark an invoice paid incorrectly. |
| Document | GPT-6.2 Sol | Light | Turn verified setup commands, CSV field definitions, and the judge walkthrough into concise instructions. |
| Ship | GPT-6.2 Sol | Medium | Verify that the deployed build loads signed out and that the sample workflow and report export work on the public URL. |
| Automate | GPT-6.2 Sol | Medium | Wire the typecheck, tests, and build to a CI trigger and diagnose failures from an observed run. |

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

## Test

### December 4, 2026

**Verification.** A clean archive of `6b9158f` installed, typechecked, passed all 12 tests, and built successfully. In a fresh browser, keyboard confirmation of `ADVICE-112` paid only `INV-104` and `INV-112`. The downloaded JSON matched the visible balances. An invalid CSV preserved the existing decision, a corrected import accepted manual advice, and the shortfall scenario displayed the ₹400 fee separately from the ₹100 difference. [Reproduction steps and observed results](docs/test-report.md)

**Codex contribution.** Codex ran the checks in a clean environment, exercised the browser controls, and compared the downloaded data with the screen. The browser walkthrough used synthetic records without an independent participant.
