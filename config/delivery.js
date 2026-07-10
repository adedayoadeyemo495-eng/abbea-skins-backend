// Placeholder delivery fees, in each order's own currency.
// Replace these with the real numbers once you have them from the client —
// or better, move this into a Settings collection editable from the admin
// dashboard so she can update fees herself without a redeploy.

const DELIVERY_FEES = {
  'South Africa': { currency: 'ZAR', fee: 120 },
  Nigeria: { currency: 'NGN', fee: 3500 },
};

function getDeliveryFee(country) {
  const entry = DELIVERY_FEES[country];
  if (!entry) throw new Error(`No delivery fee configured for ${country}`);
  return entry;
}

module.exports = { DELIVERY_FEES, getDeliveryFee };
