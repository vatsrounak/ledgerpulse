const MAX_ROWS = 2000;
const MAX_FILE_SIZE = 512 * 1024;
const MAX_FIELD_LENGTH = 250;
const MAX_AMOUNT = 100_000_000_000;
const MAX_CANDIDATES = 80_000;
const HEADERS = {
  invoices: ['invoice_id', 'customer', 'amount'],
  deposits: ['deposit_id', 'customer', 'amount'],
  payouts: ['deposit_id', 'fee', 'invoice_ids', 'allocated_amount'],
} as const;

type RecordKind = keyof typeof HEADERS;
type AccountRecord = { id: string; customer: string; amount: number };
type Payout = { id: string; fee: number | null; invoiceIds: string[]; allocated: number | null };
type AdviceInput = { depositId: string; invoiceIds: string[]; reference: string };
type PaymentAdvice = AdviceInput & { remainderAmounts?: number[] };
type Dataset = { invoices: AccountRecord[]; deposits: AccountRecord[]; payouts: Payout[]; advice?: PaymentAdvice[] };
type Source = { kind: 'payout' | 'payment-advice'; reference: string; invoiceIds: string[] };
type Allocation = { id: string; amount: number };
type Claim = { source: Source; allocations: Allocation[]; fee: number | null; feeReference: string | null };
type ClaimBreakdown = Claim & { gross: number; expected: number; difference: number };
type DepositResult =
  | (ClaimBreakdown & { status: 'Reconciled' | 'Difference found' | 'Review required'; reason?: string })
  | { status: 'Review required'; source: Source; fee: number | null; feeReference: string | null; reason: string }
  | { status: 'Ambiguous match' | 'Search limited' | 'Possible match' | 'Unmatched'; fee: number | null; feeReference: string | null; options: string[][]; limited: boolean };

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function formatRupees(paise: number): string {
  return inr.format(paise / 100);
}

export function buildFollowUpMessage(deposit: AccountRecord & DepositResult, invoices: readonly AccountRecord[]): string | null {
  if (deposit.status === 'Ambiguous match') {
    const firstInvoiceId = deposit.options[0]?.[0];
    const customer = invoices.find(({ id }) => id === firstInvoiceId)?.customer ?? deposit.customer;
    return [
      `Hi ${customer}, we received ${formatRupees(deposit.amount)} (deposit ${deposit.id}).`,
      'Could you confirm which invoices this payment covers?',
      ...deposit.options.map((ids) => '- ' + ids.join(' + ')),
      ...(deposit.limited ? ['Additional matching combinations may exist. Please reply with the exact invoice numbers.'] : []),
    ].join('\n');
  }

  if (deposit.status === 'Difference found') {
    const fee = deposit.fee === null ? '' : ` after a documented fee of ${formatRupees(deposit.fee)}`;
    const discrepancy = deposit.difference > 0 ? 'shortfall' : 'overpayment';
    return `Hi ${deposit.customer}, we received ${formatRupees(deposit.amount)} (deposit ${deposit.id}). `
      + `We expected ${formatRupees(deposit.expected)}${fee}, leaving an unexplained ${discrepancy} of ${formatRupees(Math.abs(deposit.difference))}. `
      + 'Could you clarify the difference?';
  }

  return null;
}

export function parseAmount(value: string, allowZero = false): number {
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(value)) throw new Error('Use a rupee amount such as 19500 or 19500.25.');
  const [whole, fraction = ''] = value.split('.');
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (paise > MAX_AMOUNT || (!allowZero && paise === 0)) throw new Error('Amount is outside the supported range.');
  return paise;
}

export function parseCSV(input: string): string[][] {
  if (new TextEncoder().encode(input).byteLength > MAX_FILE_SIZE) throw new Error('CSV exceeds the 512 KB limit.');
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let closed = false;

  for (const character of text) {
    if (quoted) {
      if (character === '"') { quoted = false; closed = true; }
      else field += character;
    } else if (closed && character === '"') {
      field += '"';
      quoted = true;
      closed = false;
    } else if (character === ',' || character === '\n') {
      row.push(field.trim());
      field = '';
      closed = false;
      if (character === '\n') {
        if (row.length > 1 || row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (closed) {
      throw new Error('Unexpected text after a quoted CSV field.');
    } else if (character === '"') {
      if (field) throw new Error('Unexpected quote in an unquoted CSV field.');
      quoted = true;
    } else field += character;
  }
  if (quoted) throw new Error('A quoted CSV field is missing its closing quote.');
  row.push(field.trim());
  if (row.length > 1 || row.some(Boolean)) rows.push(row);
  if (rows.length > MAX_ROWS + 1) throw new Error('Use at most 2,000 data rows per file.');
  return rows;
}

function distinctIds(ids: string[]): boolean {
  return ids.every(Boolean) && new Set(ids).size === ids.length;
}

export function readFile(kind: 'invoices' | 'deposits', text: string): AccountRecord[];
export function readFile(kind: 'payouts', text: string): Payout[];
export function readFile(kind: RecordKind, text: string): (AccountRecord | Payout)[] {
  const [headers, ...rows] = parseCSV(text);
  const expected = HEADERS[kind];
  if (!headers || headers.length !== expected.length || headers.some((header, index) => header !== expected[index])) {
    throw new Error('Expected headers: ' + expected.join(', ') + '.');
  }
  const records = new Map<string, AccountRecord | Payout>();
  for (const [index, row] of rows.entries()) {
    try {
      if (row.length !== expected.length || !row[0] || row.some((value) => value.length > MAX_FIELD_LENGTH)) {
        throw new Error('Check the column count, required ID, and 250-character field limit.');
      }
      const [id, second, third, fourth] = row;
      let record: AccountRecord | Payout;
      if (kind === 'payouts') {
        const invoiceIds = third ? third.split('|').map((item) => item.trim()) : [];
        if (!distinctIds(invoiceIds)) throw new Error('Use distinct invoice IDs separated by |.');
        if (fourth && invoiceIds.length !== 1) throw new Error('An explicit allocation requires one invoice ID.');
        record = { id, fee: second ? parseAmount(second, true) : null, invoiceIds, allocated: fourth ? parseAmount(fourth) : null };
      } else {
        if (kind === 'invoices' && id.includes('|')) {
          throw new Error('Invoice IDs cannot contain |. It separates invoice IDs in payout and payment advice references.');
        }
        if (!second) throw new Error('Enter a customer name.');
        record = { id, customer: second, amount: parseAmount(third) };
      }
      if (records.has(id) && JSON.stringify(records.get(id)) !== JSON.stringify(record)) {
        throw new Error('This ID has conflicting records.');
      }
      records.set(id, record);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error('Record ' + (index + 1) + ': ' + message);
    }
  }
  return [...records.values()];
}

function sameCustomer(first: AccountRecord, second: AccountRecord): boolean {
  return first.customer.toLowerCase() === second.customer.toLowerCase();
}

function possibleMatches(invoices: AccountRecord[], target: number, balance: Map<string, number>, budget: { remaining: number }) {
  const eligible = invoices.filter(({ id }) => {
    const amount = balance.get(id)!;
    return amount > 0 && amount <= target;
  });
  const options: string[][] = [];
  if (eligible.length > 60) return { options, limited: true };

  // If four invoices are already selected, check whether a fifth could still fit.
  const smallestRemaining = new Array<number>(eligible.length + 1);
  smallestRemaining[eligible.length] = Infinity;
  for (let index = eligible.length - 1; index >= 0; index--) {
    smallestRemaining[index] = Math.min(balance.get(eligible[index].id)!, smallestRemaining[index + 1]);
  }

  let checks = 0;
  let limited = false;
  function search(start: number, remaining: number, selected: string[]) {
    if (remaining === 0) {
      options.push(selected);
      return;
    }
    if (selected.length === 4) {
      if (smallestRemaining[start] <= remaining) limited = true;
      return;
    }
    for (let index = start; index < eligible.length; index++) {
      if (options.length >= 6 || ++checks > MAX_CANDIDATES || budget.remaining === 0) { limited = true; return; }
      budget.remaining--;
      const { id } = eligible[index];
      const amount = balance.get(id)!;
      if (amount <= remaining) search(index + 1, remaining - amount, [...selected, id]);
    }
  }
  search(0, target, []);
  return { options, limited };
}

export function reconcile({ invoices, deposits, payouts, advice = [] }: Dataset) {
  const byInvoice = new Map(invoices.map((invoice) => [invoice.id, invoice]));
  const byPayout = new Map(payouts.map((payout) => [payout.id, payout]));
  const byAdvice = new Map(advice.map((item) => [item.depositId, item]));
  const depositIds = new Set(deposits.map(({ id }) => id));
  for (const payout of payouts) {
    if (!depositIds.has(payout.id)) throw new Error('Payout ' + payout.id + ' has no matching deposit ID.');
  }
  for (const item of advice) {
    if (!depositIds.has(item.depositId)) throw new Error('Payment advice has no matching deposit ID.');
  }

  const balances = new Map(invoices.map(({ id, amount }) => [id, amount]));
  const results = new Map<string, DepositResult>();
  const claims = new Map<string, ClaimBreakdown>();
  const claimsByInvoice = new Map<string, { full: boolean; amount: number }[]>();
  const byCustomer = new Map<string, AccountRecord[]>();
  for (const invoice of invoices) {
    const customer = invoice.customer.toLowerCase();
    const group = byCustomer.get(customer) ?? [];
    group.push(invoice);
    byCustomer.set(customer, group);
  }

  for (const deposit of deposits) {
    const payout = byPayout.get(deposit.id);
    const manual = byAdvice.get(deposit.id);
    const fee = payout?.fee ?? null;
    const feeReference = fee === null ? null : deposit.id;
    const source: Source | undefined = payout?.invoiceIds.length
      ? { kind: 'payout', reference: payout.id, invoiceIds: payout.invoiceIds }
      : manual && { kind: 'payment-advice', reference: manual.reference, invoiceIds: manual.invoiceIds };
    if (!source) continue;
    const allocated = source.kind === 'payout' ? payout?.allocated ?? null : null;
    const remainderAmounts = source.kind === 'payment-advice' ? manual?.remainderAmounts : undefined;
    const allocations: Allocation[] = [];
    for (const [index, id] of source.invoiceIds.entries()) {
      const invoice = byInvoice.get(id);
      if (invoice && sameCustomer(invoice, deposit)) {
        const amount = remainderAmounts ? remainderAmounts[index] : allocated ?? invoice.amount;
        allocations.push({ id, amount });
      }
    }
    if (allocations.length !== source.invoiceIds.length || allocations.length === 0 || !source.reference.trim()
      || !distinctIds(source.invoiceIds)
      || allocations.some(({ id, amount }) => !Number.isSafeInteger(amount) || amount <= 0 || amount > balances.get(id)!)) {
      results.set(deposit.id, { status: 'Review required', fee, feeReference, source, reason: 'Check the source reference, invoice IDs, customer, and amounts.' });
      continue;
    }
    const full = allocated === null && !remainderAmounts;
    const gross = allocations.reduce((total, { amount }) => total + amount, 0);
    const expected = gross - (fee ?? 0);
    const difference = expected - deposit.amount;
    const claim = { source, allocations, fee, feeReference, gross, expected, difference };
    // A discrepant installment cannot allocate funds. Whole-invoice claims retain their overlap check.
    if (!full && difference !== 0) {
      results.set(deposit.id, expected <= 0
        ? { ...claim, status: 'Review required', reason: 'The recorded fee leaves no positive payout to reconcile.' }
        : { ...claim, status: 'Difference found' });
      continue;
    }
    claims.set(deposit.id, claim);
    for (const { id, amount } of allocations) {
      const group = claimsByInvoice.get(id) ?? [];
      group.push({ full, amount });
      claimsByInvoice.set(id, group);
    }
  }

  const conflicting = new Set<string>();
  for (const [id, group] of claimsByInvoice) {
    if (group.length > 1 && (group.some(({ full }) => full)
      || group.reduce((total, { amount }) => total + amount, 0) > balances.get(id)!)) {
      conflicting.add(id);
    }
  }
  for (const deposit of deposits) {
    const claim = claims.get(deposit.id);
    if (!claim) continue;
    const { allocations, expected, difference } = claim;
    if (allocations.some(({ id }) => conflicting.has(id))) {
      results.set(deposit.id, { ...claim, status: 'Review required', reason: 'The same invoice has incompatible allocations across deposits.' });
      continue;
    }

    if (expected <= 0) {
      results.set(deposit.id, { ...claim, status: 'Review required', reason: 'The recorded fee leaves no positive payout to reconcile.' });
      continue;
    }
    if (difference === 0) {
      for (const { id, amount } of allocations) balances.set(id, balances.get(id)! - amount);
    }
    results.set(deposit.id, { ...claim, status: difference === 0 ? 'Reconciled' : 'Difference found' });
  }

  const budget = { remaining: 300_000 };
  for (const deposit of deposits) {
    if (results.has(deposit.id)) continue;
    const payout = byPayout.get(deposit.id);
    const fee = payout?.fee ?? null;
    const eligible = byCustomer.get(deposit.customer.toLowerCase()) ?? [];
    const { options, limited } = possibleMatches(eligible, deposit.amount + (fee ?? 0), balances, budget);
    const status = options.length > 1 ? 'Ambiguous match' : limited ? 'Search limited' : options.length === 1 ? 'Possible match' : 'Unmatched';
    results.set(deposit.id, { status, fee, feeReference: fee === null ? null : deposit.id, options, limited });
  }
  return {
    deposits: deposits.map((deposit) => ({ ...deposit, ...results.get(deposit.id)! })),
    invoices: invoices.map((invoice) => ({ ...invoice, balance: balances.get(invoice.id)! })),
  };
}

export function recordPaymentAdvice(dataset: Dataset, input: AdviceInput): Dataset {
  const deposit = dataset.deposits.find(({ id }) => id === input.depositId);
  if (!deposit) throw new Error('Choose a bank deposit before adding payment advice.');
  if (dataset.payouts.some(({ id, invoiceIds }) => id === deposit.id && invoiceIds.length)) {
    throw new Error('This deposit already has invoice references from the imported payout.');
  }

  const reference = input.reference.trim();
  const invoiceIds = input.invoiceIds.map((id) => id.trim());
  if (!reference || reference.length > MAX_FIELD_LENGTH || !invoiceIds.length || !distinctIds(invoiceIds)) {
    throw new Error('Enter distinct invoice IDs and a source reference of at most 250 characters.');
  }
  const invoices = new Map(dataset.invoices.map((invoice) => [invoice.id, invoice]));
  for (const id of invoiceIds) {
    const invoice = invoices.get(id);
    if (!invoice || !sameCustomer(invoice, deposit)) throw new Error('Each invoice ID must exist and belong to this customer.');
  }

  const advice = (dataset.advice ?? []).filter((item) => item.depositId !== deposit.id);
  const before = reconcile({ ...dataset, advice });
  const open = new Map(before.invoices.map(({ id, balance }) => [id, balance]));
  const remainderAmounts = invoiceIds.map((id) => open.get(id)!);
  const includesPartialInvoice = invoiceIds.some((id) => open.get(id)! < invoices.get(id)!.amount);
  const recorded: PaymentAdvice = { depositId: deposit.id, invoiceIds, reference };
  if (includesPartialInvoice && remainderAmounts.every((amount) => amount > 0)) {
    // Keep the amounts seen when the reviewer recorded the advice, independent of deposit order.
    recorded.remainderAmounts = remainderAmounts;
  }
  return { ...dataset, advice: [...advice, recorded] };
}
