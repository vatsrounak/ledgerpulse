import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFollowUpMessage, parseAmount, parseCSV, readFile, reconcile, recordPaymentAdvice } from '../.build/ledger.mjs';
import { scenarios, sampleAdvice } from '../public/sample.mjs';

function sample(name) {
  const { invoices, deposits, payouts } = scenarios[name];
  return {
    invoices: readFile('invoices', invoices),
    deposits: readFile('deposits', deposits),
    payouts: payouts ? readFile('payouts', payouts) : [],
  };
}

const balances = (report) => report.invoices.map(({ balance }) => balance);

test('an ambiguous transfer follow-up includes the deposit and all candidate pairs', () => {
  const { deposits: [deposit], invoices } = reconcile(sample('ambiguous'));
  assert.equal(deposit.status, 'Ambiguous match');
  assert.equal(buildFollowUpMessage(deposit, invoices), [
    'Hi Northstar Studio, we received ₹20,000.00 (deposit DEP-011).',
    'Could you confirm which invoices this payment covers?',
    '- INV-104 + INV-108',
    '- INV-104 + INV-112',
  ].join('\n'));
});

test('an ambiguous transfer follow-up warns when candidate search is limited', () => {
  const customer = 'Northstar Studio';
  const { deposits: [deposit], invoices } = reconcile({
    invoices: Array.from({ length: 7 }, (_, index) => ({ id: 'I' + (index + 1), customer, amount: 1 })),
    deposits: [{ id: 'DEP-001', customer, amount: 1 }],
    payouts: [],
  });
  assert.equal(deposit.status, 'Ambiguous match');
  assert.equal(deposit.limited, true);
  assert.equal(buildFollowUpMessage(deposit, invoices), [
    'Hi Northstar Studio, we received ₹0.01 (deposit DEP-001).',
    'Could you confirm which invoices this payment covers?',
    '- I1', '- I2', '- I3', '- I4', '- I5', '- I6',
    'Additional matching combinations may exist. Please reply with the exact invoice numbers.',
  ].join('\n'));
});

test('a shortfall follow-up separates the expected credit, fee, and difference', () => {
  const { deposits: [deposit], invoices } = reconcile(sample('shortfall'));
  assert.equal(deposit.status, 'Difference found');
  assert.equal(buildFollowUpMessage(deposit, invoices),
    'Hi Northstar Studio, we received ₹19,500.00 (deposit DEP-038). '
    + 'We expected ₹19,600.00 after a documented fee of ₹400.00, leaving an unexplained shortfall of ₹100.00. '
    + 'Could you clarify the difference?');
});

test('an overpayment follow-up omits a fee when the payout has no fee record', () => {
  const data = sample('exact');
  data.deposits[0].amount = 2_010_000;
  data.payouts[0].fee = null;
  const { deposits: [deposit], invoices } = reconcile(data);
  assert.equal(deposit.status, 'Difference found');
  assert.equal(buildFollowUpMessage(deposit, invoices),
    'Hi Northstar Studio, we received ₹20,100.00 (deposit DEP-038). '
    + 'We expected ₹20,000.00, leaving an unexplained overpayment of ₹100.00. '
    + 'Could you clarify the difference?');
});

test('a matched transfer has no follow-up message', () => {
  const { deposits: [deposit], invoices } = reconcile(sample('exact'));
  assert.equal(deposit.status, 'Reconciled');
  assert.equal(buildFollowUpMessage(deposit, invoices), null);
});

test('a documented fee and a shortfall are separate, and open balances are preserved', () => {
  const result = reconcile(sample('shortfall'));
  const [deposit] = result.deposits;
  assert.equal(deposit.gross, 2_000_000);
  assert.equal(deposit.fee, 40_000);
  assert.equal(deposit.expected, 1_960_000);
  assert.equal(deposit.amount, 1_950_000);
  assert.equal(deposit.difference, 10_000);
  assert.equal(deposit.source.kind, 'payout');
  assert.deepEqual(balances(result), [1_200_000, 800_000]);
});

test('exact net settlement pays the referenced invoices', () => {
  const result = reconcile(sample('exact'));
  assert.equal(result.deposits[0].status, 'Reconciled');
  assert.equal(result.deposits[0].difference, 0);
  assert.deepEqual(balances(result), [0, 0]);
});

test('one or two exact candidates leave balances open until advice identifies the allocation', () => {
  const data = sample('ambiguous');
  const result = reconcile(data);
  assert.equal(result.deposits[0].fee, null);
  assert.equal(result.deposits[0].status, 'Ambiguous match');
  assert.deepEqual(result.deposits[0].options, [['INV-104', 'INV-108'], ['INV-104', 'INV-112']]);
  assert.deepEqual(balances(result), [1_200_000, 800_000, 800_000]);

  const single = reconcile({ ...data, invoices: data.invoices.slice(0, 2) });
  assert.equal(single.deposits[0].status, 'Possible match');
  assert.deepEqual(balances(single), [1_200_000, 800_000]);

  const resolved = reconcile(recordPaymentAdvice(data, sampleAdvice));
  assert.deepEqual(resolved.deposits[0].source, { kind: 'payment-advice', reference: 'ADVICE-112', invoiceIds: ['INV-104', 'INV-112'] });
  assert.equal(resolved.deposits[0].fee, null);
  assert.equal(resolved.deposits[0].difference, 0);
  assert.deepEqual(balances(resolved), [0, 800_000, 0]);
  assert.deepEqual(balances(reconcile(data)), [1_200_000, 800_000, 800_000]);
});

test('identical duplicate rows collapse and conflicting duplicates fail', () => {
  const data = sample('exact');
  const input = scenarios.exact.invoices;
  const duplicate = input.trimEnd().split('\n').at(-1);
  assert.deepEqual(reconcile({ ...data, invoices: readFile('invoices', input + duplicate) }), reconcile(data));
  assert.throws(() => readFile('invoices', input + 'INV-104,Northstar Studio,15000'), /conflicting records/);
});

test('invoice CSV rejects IDs containing the payout and advice separator', () => {
  const csv = 'invoice_id,customer,amount\nA,Northstar Studio,6\nB,Northstar Studio,4\nA|B,Northstar Studio,10\n';
  assert.throws(() => readFile('invoices', csv),
    /Record 3: Invoice IDs cannot contain \|\. It separates invoice IDs in payout and payment advice references\./);
});

test('payment advice can supply invoice IDs separately from a documented fee', () => {
  const data = sample('ambiguous');
  data.deposits[0].amount = 1_960_000;
  data.payouts.push({ id: 'DEP-011', fee: 40_000, invoiceIds: [], allocated: null });
  const resolved = reconcile(recordPaymentAdvice(data, sampleAdvice));
  assert.equal(resolved.deposits[0].status, 'Reconciled');
  assert.equal(resolved.deposits[0].source.reference, 'ADVICE-112');
  assert.equal(resolved.deposits[0].feeReference, 'DEP-011');
  assert.equal(resolved.deposits[0].fee, 40_000);
  assert.deepEqual(balances(resolved), [0, 800_000, 0]);
});

test('a payout record with a blank fee preserves its invoice evidence without claiming a documented fee', () => {
  const data = sample('exact');
  data.deposits[0].amount = 2_000_000;
  data.payouts = readFile('payouts', 'deposit_id,fee,invoice_ids,allocated_amount\nDEP-038,,INV-104|INV-108,\n');
  const [deposit] = reconcile(data).deposits;
  assert.equal(deposit.status, 'Reconciled');
  assert.equal(deposit.source.reference, 'DEP-038');
  assert.equal(deposit.fee, null);
  assert.equal(deposit.feeReference, null);
});

test('documented installments reconcile but remain open until the full invoice is covered', () => {
  const invoices = [{ id: 'INV-1', customer: 'Client', amount: 6_000_000 }];
  const deposits = [{ id: 'D1', customer: 'Client', amount: 2_000_000 }, { id: 'D2', customer: 'Client', amount: 3_500_000 }];
  const payouts = deposits.map(({ id, amount }) => ({ id, fee: 0, invoiceIds: ['INV-1'], allocated: amount }));
  const result = reconcile({ invoices, deposits, payouts });
  assert.deepEqual(result.deposits.map(({ status }) => status), ['Reconciled', 'Reconciled']);
  assert.deepEqual(balances(result), [500_000]);
  assert.equal(result.deposits[0].fee, 0);
  payouts[1].allocated = 4_500_000;
  deposits[1].amount = 4_500_000;
  const overlap = reconcile({ invoices, deposits, payouts });
  assert.deepEqual(overlap.deposits.map(({ status }) => status), ['Review required', 'Review required']);
  assert.deepEqual(balances(overlap), [6_000_000]);
});

test('payment advice settles a suggested remainder without reopening the earlier installment', () => {
  const invoices = [{ id: 'INV-1', customer: 'Client', amount: 10_000 }];
  const deposits = [{ id: 'D1', customer: 'Client', amount: 6_000 }, { id: 'D2', customer: 'Client', amount: 4_000 }];
  const payouts = [{ id: 'D1', fee: 0, invoiceIds: ['INV-1'], allocated: 6_000 }];
  const dataset = { invoices, deposits, payouts };
  const before = reconcile(dataset);
  assert.equal(before.deposits[0].status, 'Reconciled');
  assert.equal(before.deposits[1].status, 'Possible match');
  assert.deepEqual(balances(before), [4_000]);

  const advice = { depositId: 'D2', invoiceIds: ['INV-1'], reference: 'REMAINDER' };
  const recorded = recordPaymentAdvice(dataset, advice);
  for (const data of [recorded, recordPaymentAdvice(recorded, advice), { ...recorded, deposits: [...deposits].reverse() }]) {
    const result = reconcile(data);
    assert.ok(result.deposits.every(({ status }) => status === 'Reconciled'));
    assert.deepEqual(result.deposits.find(({ id }) => id === 'D2').allocations, [{ id: 'INV-1', amount: 4_000 }]);
    assert.deepEqual(result.deposits.find(({ id }) => id === 'D1'), before.deposits[0]);
    assert.deepEqual(balances(result), [0]);
  }
});

test('a discrepant installment leaves a separate exact installment reconciled in either order', () => {
  const invoices = [{ id: 'INV-1', customer: 'Client', amount: 10_000 }];
  const deposits = [{ id: 'D1', customer: 'Client', amount: 6_000 }, { id: 'D2', customer: 'Client', amount: 4_000 }];
  const payouts = [
    { id: 'D1', fee: 0, invoiceIds: ['INV-1'], allocated: 6_000 },
    { id: 'D2', fee: 200, invoiceIds: ['INV-1'], allocated: 5_000 },
  ];
  for (const order of [deposits, [...deposits].reverse()]) {
    const result = reconcile({ invoices, deposits: order, payouts });
    const exact = result.deposits.find(({ id }) => id === 'D1');
    const discrepancy = result.deposits.find(({ id }) => id === 'D2');
    assert.equal(exact.status, 'Reconciled');
    assert.equal(discrepancy.status, 'Difference found');
    assert.equal(discrepancy.fee, 200);
    assert.equal(discrepancy.expected, 4_800);
    assert.equal(discrepancy.difference, 800);
    assert.deepEqual(balances(result), [4_000]);
  }
});

test('full claims across deposits remain open, regardless of the order of the deposits', () => {
  const data = sample('exact');
  data.deposits.push({ ...data.deposits[0], id: 'SECOND' });
  data.payouts.push({ ...data.payouts[0], id: 'SECOND' });
  for (const deposits of [data.deposits, [...data.deposits].reverse()]) {
    const result = reconcile({ ...data, deposits });
    assert.deepEqual(result.deposits.map(({ status }) => status), ['Review required', 'Review required']);
    assert.deepEqual(balances(result), [1_200_000, 800_000]);
  }
});

test('overlapping claims preserve fee and difference details without allocating either deposit', () => {
  const data = sample('shortfall');
  data.deposits.push({ ...data.deposits[0], id: 'SECOND', amount: 1_960_000 });
  data.payouts.push({ ...data.payouts[0], id: 'SECOND' });
  const result = reconcile(data);
  const [short, exact] = result.deposits;
  assert.equal(short.status, 'Review required');
  assert.match(short.reason, /incompatible allocations/);
  assert.equal(short.gross, 2_000_000);
  assert.equal(short.fee, 40_000);
  assert.equal(short.feeReference, 'DEP-038');
  assert.equal(short.expected, 1_960_000);
  assert.equal(short.difference, 10_000);
  assert.equal(exact.status, 'Review required');
  assert.equal(exact.difference, 0);
  assert.deepEqual(balances(result), [1_200_000, 800_000]);
});

test('missing or cross-customer references leave allocations open and imported refs are protected', () => {
  const data = sample('exact');
  assert.throws(() => recordPaymentAdvice(data, { ...sampleAdvice, depositId: 'DEP-038' }), /imported payout/);
  data.deposits[0].customer = 'Different client';
  assert.equal(reconcile(data).deposits[0].status, 'Review required');
  data.payouts[0].id = 'D-UNKNOWN';
  assert.throws(() => reconcile(data), /no matching deposit/);
  const direct = sample('ambiguous');
  direct.invoices[2].customer = 'Another customer';
  assert.throws(() => recordPaymentAdvice(direct, sampleAdvice), /belong to this customer/);
  assert.deepEqual(balances(reconcile(direct)), [1_200_000, 800_000, 800_000]);
});

test('CSV accepts BOMs, CRLF, commas and doubled quotes', () => {
  const records = readFile('invoices', '\uFEFFinvoice_id,customer,amount\r\nA,"Hill, ""North""",100.07\r\n');
  assert.deepEqual(records, [{ id: 'A', customer: 'Hill, "North"', amount: 10007 }]);
  assert.throws(() => parseCSV('a,"open'), /closing quote/);
  assert.throws(() => parseCSV('a,"ok"text'), /Unexpected text/);
  assert.throws(() => readFile('invoices', 'wrong,customer,amount\n'), /Expected headers/);
  assert.throws(() => readFile('invoices', 'invoice_id,customer,amount\n,,\n'), /required ID/);
  assert.throws(() => parseCSV('₹'.repeat(200_000)), /512 KB/);
});

test('currency uses integer paise and rejects invalid amounts', () => {
  assert.equal(parseAmount('19500.01'), 1950001);
  assert.equal(parseAmount('0.00', true), 0);
  for (const amount of ['0', '0.001', '-1', '₹400', '12,000', '1e3']) {
    assert.throws(() => parseAmount(amount));
  }
});

test('a bounded search reports its limit and leaves balances open', () => {
  const invoices = Array.from({ length: 61 }, (_, index) => ({ id: String(index), customer: 'Client', amount: 100 }));
  const deposits = [{ id: 'D1', customer: 'Client', amount: 100 }];
  const result = reconcile({ invoices, deposits, payouts: [] });
  assert.equal(result.deposits[0].status, 'Search limited');
  assert.equal(result.deposits[0].limited, true);
  assert.ok(result.invoices.every(({ balance }) => balance === 100));
});

test('reaching the four-invoice search limit is distinct from finding no combination', () => {
  const invoices = Array.from({ length: 5 }, (_, index) => ({ id: String(index), customer: 'Client', amount: 100 }));
  const deposits = [{ id: 'D1', customer: 'Client', amount: 500 }];
  const limited = reconcile({ invoices, deposits, payouts: [] });
  assert.equal(limited.deposits[0].status, 'Search limited');
  assert.deepEqual(limited.deposits[0].options, []);
  assert.deepEqual(balances(limited), [100, 100, 100, 100, 100]);

  const unmatched = reconcile({ invoices, deposits: [{ ...deposits[0], amount: 450 }], payouts: [] });
  assert.equal(unmatched.deposits[0].status, 'Unmatched');
  assert.equal(unmatched.deposits[0].limited, false);
});
