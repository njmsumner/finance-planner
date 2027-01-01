## Data Types and Enums

```js
const DEFAULT_ACCOUNT_DATA = {
  account_name: '',
  balance: 0,
  save_rate: 0,
  interest_rate: 0,
};

const DEFAULT_LOAN_DATA = {
  loan_name: '',
  account_from: '',
  monthly_payment: 0,
  num_months: 0,
  loan_amount: 0,
};

const DEFAULT_PROPERTY_DATA = {
  enabled: true,
  property_name: '',
  property_value: 0,
  loan_amount: 0,
  monthly_payment: 0,
  interest_rate: 0,
  appreciation_rate: 0,
  monthly_overpayment: 0,
  cost: 0,
};

const eventTypeConfig = {
  target_total: { amountDesc: 'Target Total', elements: ['elAmount'] },
  target_total_balance: {
    amountDesc: 'Target Total Balance',
    elements: ['elAmount'],
  },
  target_property_own: {
    amountDesc: 'Target Own Property',
    elements: ['elProperty'],
  },
  cash_payment: { elements: ['elAccountFrom', 'elAmount'] },
  cash_receipt: { elements: ['elAccountTo', 'elAmount'] },
  cash_transfer: {
    elements: ['elAccountFrom', 'elAccountTo', 'elAmount', 'elTransferType'],
  },
  change_save_rate: { amountDesc: 'Change Amount', elements: ['elAccountTo', 'elAmount'] },
  start_payment_plan: {
    amountDesc: 'Monthly Payment',
    elements: ['elAccountFrom', 'elAmount', 'elNumMonths'],
  },
  remortgage: { elements: ['elProperty', 'elInterest', 'elNumYears'] },
  overpayment: { elements: ['elAccountFrom', 'elAmount', 'elProperty'] },
  overpayment_plan: {
    elements: ['elAccountFrom', 'elAmount', 'elProperty', 'elNumMonths'],
  },
  settle_mortgage: { elements: ['elAccountFrom', 'elProperty'] },
  revalue_property: { amountDesc: 'New Value', elements: ['elAmount', 'elProperty'] },
  sell_property: { amountDesc: 'Sale Amount', elements: ['elAccountTo', 'elProperty'] },
  buy_property: { elements: ['elAccountFrom', 'elProperty'] },
  let_property: { amountDesc: 'Rent Amount', elements: ['elAccountTo', 'elAmount', 'elProperty'] },
  let_property_stop: { elements: ['elProperty'] },
};
```
