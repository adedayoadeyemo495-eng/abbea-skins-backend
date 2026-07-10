// Abbéa Skins sells in two countries with two separate Paystack business
// accounts (Nigeria/NGN and South Africa/ZAR) — Paystack, like most African
// payment gateways, ties one integration to one settlement currency, so a
// single account can't process both. This helper picks the right keys based
// on the currency of the order.

function getPaystackKeys(currency) {
  if (currency === 'NGN') {
    return {
      publicKey: process.env.PAYSTACK_NGN_PUBLIC_KEY,
      secretKey: process.env.PAYSTACK_NGN_SECRET_KEY,
    };
  }
  if (currency === 'ZAR') {
    return {
      publicKey: process.env.PAYSTACK_ZAR_PUBLIC_KEY,
      secretKey: process.env.PAYSTACK_ZAR_SECRET_KEY,
    };
  }
  throw new Error(`Unsupported currency: ${currency}`);
}

module.exports = { getPaystackKeys };
