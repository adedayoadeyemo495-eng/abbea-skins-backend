// Placeholder bank account details for the "Pay by Bank Transfer" option.
// Replace these with Abbéa Skins' real business bank accounts before launch —
// one South African account (ZAR) and one Nigerian account (NGN), since
// customers pay into whichever account matches their delivery country.

const BANK_ACCOUNTS = {
  'South Africa': {
    currency: 'ZAR',
    bankName: 'REPLACE_WITH_BANK_NAME', // e.g. "Standard Bank"
    accountName: 'REPLACE_WITH_ACCOUNT_NAME', // e.g. "Abbéa Skins (Pty) Ltd"
    accountNumber: 'REPLACE_WITH_ACCOUNT_NUMBER',
    branchCode: 'REPLACE_WITH_BRANCH_CODE',
  },
  Nigeria: {
    currency: 'NGN',
    bankName: 'Moniepoint MFB',
    accountName: 'Adetolu Abimbola Ogunro / Abbea body care',
    accountNumber: '8039535605',
    branchCode: '',
  },
};

function getBankAccount(country) {
  const entry = BANK_ACCOUNTS[country];
  if (!entry) throw new Error(`No bank account configured for ${country}`);
  return entry;
}

module.exports = { BANK_ACCOUNTS, getBankAccount };
