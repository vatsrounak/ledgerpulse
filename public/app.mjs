import { buildFollowUpMessage, formatRupees as rupees, readFile, reconcile, recordPaymentAdvice } from './ledger.mjs';
import { sampleAdvice, scenarios } from './sample.mjs';

const get = (id) => document.getElementById(id);
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const sum = (records) => records.reduce((total, record) => total + record.amount, 0);
const statusClass = (status) => status === 'Reconciled' ? 'positive' : 'attention';
const followUpAction = '<div class="follow-up-action"><button type="button" class="button secondary" data-copy-follow-up>Copy follow-up message</button></div>';
let dataset;
let report;
let activeId;
let scenario = 'ambiguous';

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function readDataset({ invoices, deposits, payouts }) {
  const read = (kind, content) => {
    try {
      return readFile(kind, content);
    } catch (error) {
      throw new Error(kind.charAt(0).toUpperCase() + kind.slice(1) + ' CSV. ' + error.message);
    }
  };
  const next = {
    invoices: read('invoices', invoices),
    deposits: read('deposits', deposits),
    payouts: payouts == null ? [] : read('payouts', payouts),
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
  const fee = item.feeReference
    ? [['Payout fee record ' + item.feeReference, rupees(item.fee)]]
    : [];
  const records = [
    ...reference, ...allocations, ...fee,
    ['Bank deposit ' + item.id, rupees(item.amount)],
  ];
  return '<details class="sources"' + (item.source?.kind === 'payment-advice' ? ' open' : '') + '><summary>View source records</summary><ul>'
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
      ? 'These invoice balances fit the bank credit' + (item.fee > 0 ? ' plus the documented fee' : '') + '. Use payment advice to identify the invoices.'
      : 'Use payment advice to identify which invoices the deposit covers.');
    return '<div class="review-result"><p>' + escape(explanation) + '</p>'
      + (options ? '<ul class="match-options" aria-label="Possible invoice allocations">' + options + '</ul>' : '')
      + (item.limited ? '<p>Search limit reached. The list may omit possible matches.</p>' : '')
      + (item.status === 'Ambiguous match' ? followUpAction : '') + '</div>'
      + moneyBreakdown([['Bank credit', rupees(item.amount)], ['Fee', fee]]) + sourceRecords(item);
  }
  const title = item.difference > 0 ? 'Unexplained shortfall' : item.difference < 0 ? 'Unexplained surplus' : 'Remaining difference';
  const explanation = item.reason ?? (item.difference
    ? 'Review the difference before marking invoices paid.'
    : 'The bank credit matches the recorded allocation.');
  const sign = item.difference > 0 ? '+' : item.difference < 0 ? '−' : '';
  return '<div class="payout-result ' + statusClass(item.status) + '"><div><p>' + title + '</p><strong>'
    + sign + rupees(Math.abs(item.difference)) + '</strong></div><p>' + escape(explanation) + '</p>'
    + (item.status === 'Difference found' ? followUpAction : '') + '</div>'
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
  const advice = (dataset.advice ?? []).find(({ depositId }) => depositId === activeId);
  get('review').hidden = selected.source?.kind === 'payout';
  get('sample-advice').hidden = scenario !== 'ambiguous' || Boolean(advice);
  get('review-ids').value = advice?.invoiceIds.join('|') ?? '';
  get('review-reference').value = advice?.reference ?? '';
  get('review-error').hidden = true;
  get('invoice-rows').innerHTML = report.invoices.map((invoice) => {
    const paid = invoice.balance === 0;
    const label = paid ? 'Paid' : invoice.balance < invoice.amount ? 'Partially paid' : 'Open';
    return '<tr><th scope="row">' + escape(invoice.id) + '</th><td>' + escape(invoice.customer) + '</td><td>' + rupees(invoice.amount)
      + '</td><td>' + rupees(invoice.balance) + '</td><td class="' + (paid ? 'positive' : '') + '">' + label + '</td></tr>';
  }).join('');
  if (announce) get('announcement').textContent = selected.status + (selected.difference === undefined ? '.' : '. Difference ' + rupees(Math.abs(selected.difference)) + '.');
}

function setDataset(next, nextScenario, depositId) {
  const nextReport = reconcile(next);
  dataset = next;
  report = nextReport;
  scenario = nextScenario;
  activeId = depositId ?? report.deposits[0].id;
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

get('payout-details').addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-copy-follow-up]');
  if (!button) return;
  const deposit = report.deposits.find(({ id }) => id === activeId);
  const message = buildFollowUpMessage(deposit, report.invoices);
  if (message === null) return;

  const announcement = get('announcement');
  announcement.textContent = '';
  try {
    await navigator.clipboard.writeText(message);
    if (button.isConnected) {
      button.nextElementSibling?.remove();
      announcement.textContent = 'Copied follow-up message';
    }
    return;
  } catch {
    // Try copying a text selection when clipboard access is unavailable.
  }
  if (!button.isConnected) return;

  const field = button.nextElementSibling ?? document.createElement('textarea');
  field.className = 'follow-up-message';
  field.setAttribute('aria-label', 'Follow-up message');
  field.readOnly = true;
  field.value = message;
  button.after(field);
  field.focus();
  field.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    // Leave the text selected so the user can copy it manually.
  }
  if (copied) {
    field.remove();
    button.focus();
  }
  announcement.textContent = copied ? 'Copied follow-up message' : 'Follow-up message selected for manual copy';
});

function applyAdvice(invoiceIds, reference) {
  const error = get('review-error');
  try {
    const next = recordPaymentAdvice(dataset, { depositId: activeId, invoiceIds, reference });
    setDataset(next, scenario, activeId);
    get('detail-title').focus();
  } catch (cause) {
    error.textContent = cause.message;
    error.hidden = false;
  }
}

get('apply-sample-advice').addEventListener('click', () => applyAdvice(sampleAdvice.invoiceIds, sampleAdvice.reference));
get('review-form').addEventListener('submit', (event) => {
  event.preventDefault();
  applyAdvice(get('review-ids').value.split('|'), get('review-reference').value);
});

get('export').addEventListener('click', () => {
  const body = { version: 1, currency: 'INR', units: 'paise', sample: Boolean(scenario), paymentAdvice: dataset.advice ?? [], ...report };
  download('ledgerpulse-report.json', JSON.stringify(body, null, 2) + '\n', 'application/json');
});

const dialog = get('import-dialog');
let importGeneration = 0;
get('import-open').addEventListener('click', () => dialog.showModal());
get('import-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  importGeneration++;
  get('import-button').disabled = false;
  get('import-error').hidden = true;
});
document.querySelectorAll('.template').forEach((button) => button.addEventListener('click', () => {
  const { kind } = button.dataset;
  download('ledgerpulse-' + kind + '.csv', scenarios.exact[kind], 'text/csv;charset=utf-8');
}));

get('import-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = get('import-button');
  if (button.disabled) return;
  const generation = ++importGeneration;
  const alert = get('import-error');
  alert.hidden = true;
  button.disabled = true;
  try {
    const kinds = ['invoices', 'deposits', 'payouts'];
    const files = await Promise.all(kinds.map(async (kind) => {
      const file = get(kind + '-file').files[0];
      if (!file) return [kind, null];
      try {
        if (file.size > 512 * 1024) throw new Error('CSV exceeds the 512 KB limit.');
        return [kind, await file.text()];
      } catch (error) {
        throw new Error(kind.charAt(0).toUpperCase() + kind.slice(1) + ' CSV. ' + error.message);
      }
    }));
    if (!dialog.open || generation !== importGeneration) return;
    const next = readDataset(Object.fromEntries(files));
    setDataset(next, '');
    get('import-form').reset();
    dialog.close();
  } catch (error) {
    if (!dialog.open || generation !== importGeneration) return;
    alert.textContent = error.message;
    alert.hidden = false;
  } finally {
    if (generation === importGeneration) button.disabled = false;
  }
});

setDataset(readDataset(scenarios.ambiguous), 'ambiguous');
