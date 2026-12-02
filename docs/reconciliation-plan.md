# LedgerPulse reconciliation plan

Approved on December 3, 2026 IST. The first release answers which invoices a freelancer can safely mark paid and which source supports the decision.

## Decisions

- Ship a no-login browser workbench, with CSV import and JSON export. Keep the reconciliation engine independent of the UI so the browser and automated tests use the same TypeScript implementation. A CLI is deferred.
- Start with a synthetic ₹20,000 deposit that fits two invoice pairs. The reviewer can record invoice IDs and a source reference from payment advice. Show where the allocation came from. Update balances only when same-customer references, compatible allocations and exact bank arithmetic agree.
- Show invoice totals, the documented fee, expected net and observed bank credit on distinct lines. Any remaining signed difference stays open for review. Use integer paise and identify a missing fee record explicitly.

## Acceptance checks

| Case | Expected behavior |
| --- | --- |
| ₹20,000 transfer and open invoices of ₹12,000, ₹8,000 and ₹8,000 | Both possible pairs appear. All invoices stay open. |
| Payment advice ADVICE-112 names INV-104 and INV-112 | Both named invoices become paid. INV-108 remains open at ₹8,000. The advice is visible in the browser and the report. |
| A single possible pair without an invoice reference | Show the candidate and leave the invoice balances open. |
| ₹20,000 documented gross less a ₹400 fee | ₹19,600 bank credit reconciles. ₹19,500 bank credit shows a ₹100 unexplained shortfall separately and keeps the balances open. |
| Two documented installments of ₹20,000 and ₹35,000 on a ₹60,000 invoice | Both allocations reconcile and ₹5,000 remains open. |
| Duplicate rows, overlapping or cross-customer references, and invalid imports | Identical rows collapse. Conflicting rows are rejected. Invalid or incompatible allocations stay open. A rejected import preserves the current workspace. |

## Build order

1. Port and test the prototype engine as TypeScript. Reuse its CSV structure, sample amounts and core regression cases.
2. Connect the prototype's browser layout to the compiled engine and verify the three sample scenarios.
3. Connect payment advice, CSV import, and report export. Verify the completed walkthrough before recording Build evidence.

Plan decisions and acceptance cases are captured in the evidence pack. CI activation and publishing follow at their respective lifecycle stages.
