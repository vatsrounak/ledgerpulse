# LedgerPulse Test checkpoint

**Tested December 4, 2026 IST.** The test run used a clean archive of commit `6b9158f527e20a0287f5bc90b879c9b3a842f2da` with Node.js 25.2.0 and npm 11.6.2. The archive contained the committed files. The browser loaded its static build in a fresh tab without signing in.

## Reproduce the build checks

Run these commands from the LedgerPulse repository root.

```sh
checkout=$(mktemp -d)
git archive 6b9158f527e20a0287f5bc90b879c9b3a842f2da | tar -x -C "$checkout"
cd "$checkout"
npm ci
npm run typecheck
npm test
npm run build
PORT=4194 npm run preview
```

Dependency installation, typechecking, and the static build succeeded. All **12 tests passed**. They cover provisional matches, duplicated IDs, overlapping claims, installments, input validation, and bounded search. [Test cases](../test/ledger.test.mjs)

## Observed browser results

| Check | Action | Expected and observed result |
| --- | --- | --- |
| Ambiguous deposit | Open the default sample. | Both `INV-104 + INV-108` and `INV-104 + INV-112` appear as possible allocations for ₹20,000. All three invoices are open. |
| Confirm with payment advice | Activate **Use sample payment advice** with Enter. | The source panel shows `ADVICE-112`. `INV-104` and `INV-112` display **Paid** with ₹0 balances. `INV-108` stays open at ₹8,000. Focus moves to **Deposit review**. |
| Report export | Select **Export report** and inspect the downloaded JSON. | The report uses integer paise, records `ADVICE-112`, and gives the three invoice balances as `0`, `800000`, and `0`. The reconciled deposit has a zero difference. |
| Invalid CSV and recovery | Import the ambiguous sample's invoice and deposit CSVs, with an extra `INV-104` row for ₹13,000 in the invoice file. Then retry with the original invoice CSV. | The conflicting ID is rejected. After closing the dialog, the prior balances and `ADVICE-112` are still visible. The corrected import opens an imported workspace. Entering `QA-ADVICE-108` for `INV-104` and `INV-108` pays those two and leaves `INV-112` open at ₹8,000. |
| Exact payout | Select **Documented payout**. | The expected and observed bank credit are ₹19,600 and the difference is ₹0. |
| Shortfall | Select **Payout shortfall**. | The ₹400 documented fee and the +₹100 unexplained shortfall are shown separately. The observed bank credit is ₹19,500 and both invoices stay open. |
| Narrow layout | View the shortfall at a 375px viewport. | The document width is 375px and the difference status remains visible. |

The browser walkthrough was performed by Codex using synthetic records. Independent tester timing and public release verification remain open.
