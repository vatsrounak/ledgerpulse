import { readFile, reconcile } from './ledger.mjs';
import { scenarios } from './sample.mjs';

const get = (id) => document.getElementById(id);
const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const rupees = (paise) => money.format(paise / 100);
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const sum = (records) => records.reduce((total, record) => total + record.amount, 0);
const statusClass = (status) => status === 'Reconciled' ? 'positive' : 'attention';
let dataset;
let report;
let activeId;
let scenario = 'ambiguous';

function readDataset({ invoices, deposits, payouts }) {
  const next = {
    invoices: readFile('invoices', invoices),
    deposits: readFile('deposits', deposits),
    payouts: payouts == null ? [] : readFile('payouts', payouts),
  };
  if (!next.invoices.length || !next.deposits.length) throw new Error('Include at least one invoice and one deposit.');
  return next;
}

function sourceRecords(item) {
  const allocations = (item.allocations ?? []).map(({ id, amount }) => ['Invoice ' + id, rupees(amount)]);
  const reference = item.source
    ? [[item.source.kind === 'payout' ? 'Imported payout record' : 'Recorded payment advice', item.source.reference]]
    : [];
  if (item.source && !allocations.length) reference.push(['Referenced invoices', item.source.invoiceIds.join(', ')]);
  const fee = item.fee !== null && (item.source?.kind === 'payout' || item.feeReference)
    ? [['Payout fee record', rupees(item.fee)]]
    : [];
  const records = [
    ...reference, ...allocations, ...fee,
    ['Bank deposit ' + item.id, rupees(item.amount)],
  ];
  return '<details class="sources"><summary>View source records</summary><ul>'
    + records.map(([label, value]) => '<li><span>' + escape(label) + '</span><strong>' + escape(value) + '</strong></li>').join('')
    + '</ul></details>';
}

function moneyBreakdown(lines) {
  return '<dl class="math">'
    + lines.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('')
    + '</dl>';
}

function payoutDetails(item) {
  const fee = item.fee === null ? 'No fee record' : rupees(item.fee);
  if (item.difference === undefined) {
    const options = (item.options ?? []).map((ids) => '<li>' + ids.map(escape).join(' + ') + '</li>').join('');
    const explanation = item.reason ?? (options
      ? 'These invoice amounts fit the deposit. Use payment advice to confirm which invoices were paid.'
      : 'Use payment advice to identify which invoices the deposit covers.');
    return '<div class="review-result"><p>' + escape(explanation) + '</p>'
      + (options ? '<ul class="match-options" aria-label="Possible invoice allocations">' + options + '</ul>' : '')
      + (item.limited ? '<p>Search limit reached. The list may omit possible matches.</p>' : '') + '</div>'
      + moneyBreakdown([['Bank credit', rupees(item.amount)], ['Fee', fee]]) + sourceRecords(item);
  }
  const title = item.difference > 0 ? 'Unexplained shortfall' : item.difference < 0 ? 'Unexplained surplus' : 'Remaining difference';
  const explanation = item.difference ? 'Review the difference before marking invoices paid.' : 'The bank credit matches the recorded allocation.';
  const sign = item.difference > 0 ? '+' : item.difference < 0 ? '−' : '';
  return '<div class="payout-result ' + statusClass(item.status) + '"><div><p>' + title + '</p><strong>'
    + sign + rupees(Math.abs(item.difference)) + '</strong></div><p>' + explanation + '</p></div>'
    + moneyBreakdown([
      ['Invoice total', rupees(item.gross)], [item.fee === null ? 'Fee' : 'Documented fee', fee],
      ['Expected bank credit', rupees(item.expected)], ['Observed bank credit', rupees(item.amount)],
    ]) + sourceRecords(item);
}

function render(announce = false) {
  const selected = report.deposits.find(({ id }) => id === activeId);
  get('workspace-context').textContent = (scenario ? 'Synthetic sample' : 'Imported workspace') + ' · INR';
  const open = report.deposits.filter(({ status }) => status !== 'Reconciled').length;
  get('summary').innerHTML = [
    ['Invoice total', rupees(sum(report.invoices))],
    ['Bank credits', rupees(sum(report.deposits))],
    ['Deposits to review', open],
  ].map(([label, value]) => '<div class="metric"><span>' + label + '</span><strong>' + value + '</strong></div>').join('');
  get('deposit-count').textContent = report.deposits.length;
  get('deposits').innerHTML = report.deposits.map((item, index) => '<button type="button" class="deposit" data-index="' + index + '" aria-pressed="' + (item.id === activeId) + '"><span class="deposit-top"><strong>'
    + escape(item.customer) + '</strong><span>' + rupees(item.amount) + '</span></span><span class="deposit-bottom"><span>' + escape(item.id)
    + '</span><span class="' + statusClass(item.status) + '">' + item.status + '</span></span></button>').join('');
  get('deposit-meta').textContent = selected.id + ' · ' + selected.customer;
  get('status').className = 'status ' + statusClass(selected.status);
  get('status').textContent = selected.status;
  get('payout-details').innerHTML = payoutDetails(selected);
  get('invoice-rows').innerHTML = report.invoices.map((invoice) => {
    const paid = invoice.balance === 0;
    const label = paid ? 'Paid' : invoice.balance < invoice.amount ? 'Partially paid' : 'Open';
    return '<tr><th scope="row">' + escape(invoice.id) + '</th><td>' + escape(invoice.customer) + '</td><td>' + rupees(invoice.amount)
      + '</td><td>' + rupees(invoice.balance) + '</td><td class="' + (paid ? 'positive' : '') + '">' + label + '</td></tr>';
  }).join('');
  if (announce) get('announcement').textContent = selected.status + (selected.difference === undefined ? '.' : '. Difference ' + rupees(Math.abs(selected.difference)) + '.');
}

function setDataset(next, nextScenario) {
  const nextReport = reconcile(next);
  dataset = next;
  report = nextReport;
  scenario = nextScenario;
  activeId = report.deposits[0].id;
  get('scenario').value = scenario;
  render(true);
}

for (const [key, sample] of Object.entries(scenarios)) {
  const option = document.createElement('option');
  option.value = key;
  option.textContent = sample.label;
  get('scenario').append(option);
}
get('scenario').addEventListener('change', (event) => setDataset(readDataset(scenarios[event.target.value]), event.target.value));
get('reset').addEventListener('click', () => setDataset(readDataset(scenarios.ambiguous), 'ambiguous'));
get('deposits').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-index]');
  if (!button) return;
  activeId = report.deposits[Number(button.dataset.index)].id;
  render(true);
  get('deposits').querySelector('[aria-pressed="true"]').focus();
});

setDataset(readDataset(scenarios.ambiguous), 'ambiguous');
