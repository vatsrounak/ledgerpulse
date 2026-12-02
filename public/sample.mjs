const invoiceRows = 'invoice_id,customer,amount\nINV-104,Northstar Studio,12000\nINV-108,Northstar Studio,8000\n';
const depositHeader = 'deposit_id,customer,amount\n';
const payoutRows = 'deposit_id,fee,invoice_ids,allocated_amount\nDEP-038,400,INV-104|INV-108,\n';

export const scenarios = {
  ambiguous: {
    label: 'Ambiguous bank transfer',
    invoices: invoiceRows + 'INV-112,Northstar Studio,8000\n',
    deposits: depositHeader + 'DEP-011,Northstar Studio,20000\n',
    payouts: null,
  },
  exact: {
    label: 'Documented payout',
    invoices: invoiceRows,
    deposits: depositHeader + 'DEP-038,Northstar Studio,19600\n',
    payouts: payoutRows,
  },
  shortfall: {
    label: 'Payout shortfall',
    invoices: invoiceRows,
    deposits: depositHeader + 'DEP-038,Northstar Studio,19500\n',
    payouts: payoutRows,
  },
};

export const sampleAdvice = {
  depositId: 'DEP-011',
  invoiceIds: ['INV-104', 'INV-112'],
  reference: 'ADVICE-112',
};
