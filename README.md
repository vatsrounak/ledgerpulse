# LedgerPulse

LedgerPulse helps freelancers see which invoices a bank deposit pays, what evidence supports the allocation, and what still needs review. The browser workbench uses synthetic samples and opens without an account.

![LedgerPulse workbench showing an ambiguous transfer and the Copy follow-up message button](docs/demo-preview.png)

[Watch the 90-second demo video](https://youtu.be/4XRgIugi4ao)

## Judge quick check

1. Open the [live demo](https://vatsrounak.github.io/ledgerpulse/) or start the [local preview](#run-locally). The default **Ambiguous bank transfer** sample shows two possible allocations for ₹20,000. Select **Copy follow-up message** to ask which invoices it covers. All three invoices are open.
2. Select **Use sample payment advice**. `ADVICE-112` pays `INV-104` and `INV-112`. `INV-108` stays open at ₹8,000. **View source records** shows the reference. **Export report** downloads the same decision and balances as JSON.
3. In **Sample scenario**, select **Payout shortfall**. The documented fee is ₹400, the expected credit is ₹19,600, and the observed ₹19,500 credit leaves a separate ₹100 shortfall. Select **Documented payout** to see both invoices paid when the observed credit is ₹19,600.

## Run locally

Use Node.js 22 or later. From the repository root:

```sh
npm ci
npm run typecheck
npm test
npm run build
npm run preview
```

Open the local URL printed by the last command. `npm run dev` builds and starts the local server. Set `PORT` to change its port. The built site is in `dist/`.

## CSV format

Open **Import CSVs** to download the three matching templates. Use the headers in the order shown. Monetary values are in rupees with up to two decimal places. Use consistent customer names across the invoice and bank exports.

| File | Header row | Required values |
| --- | --- | --- |
| Invoices | `invoice_id,customer,amount` | Unique invoice ID, customer, and positive amount. |
| Bank deposits | `deposit_id,customer,amount` | Unique bank deposit ID, customer, and positive amount. |
| Payout details | `deposit_id,fee,invoice_ids,allocated_amount` | The matching deposit ID. Leave the fee blank when no fee is documented. Use `0` for a documented zero fee. Separate known invoice IDs with a vertical bar. Use the last column for a documented installment on a single invoice. |

The payout file is optional. Invoice IDs cannot contain `|` because it separates invoice IDs in payout and payment advice references. Each CSV supports up to 2,000 records and 512 KB. Identical duplicate IDs collapse into one record. A conflicting ID rejects the import and preserves the current workspace. Amount-only suggestions can include up to four invoices from the same customer. The workbench marks incomplete searches as limited and keeps suggested allocations open until a source confirms them.

Imported files and payment advice stay in browser memory for the open session. If you need a record, select **Export report** before closing or replacing the workspace. Report amounts are in integer paise.

## Codex evidence pack

All eight lifecycle stages, commit-pinned proofs, CI runs, and linked stage reports are indexed in **[EVIDENCE.md](EVIDENCE.md)**:

- **[EVIDENCE.md](EVIDENCE.md)** — Full 8-stage index (Understand → Automate), live verification results, and PR/Actions links.
- **[docs/model-discipline-benchmark.md](docs/model-discipline-benchmark.md)** — Stage-by-stage model & reasoning-effort log plus both controlled and unscripted A/B benchmarks.
- **[AGENTS.md](AGENTS.md)** — Repository instructions and development checks that guided Codex across sessions.
- **`docs/` stage reports** — [Payout research](docs/understand-payout-research.md), [reconciliation plan](docs/reconciliation-plan.md), [test report](docs/test-report.md), and [review report](docs/review-report.md).
