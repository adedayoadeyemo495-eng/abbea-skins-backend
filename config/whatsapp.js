// Sends a WhatsApp message to the store owner whenever a new order comes in.
//
// Uses CallMeBot — a free, unofficial WhatsApp gateway. It is NOT an
// official WhatsApp/Meta product, just a widely-used community service.
// It's simple and free, but can occasionally be slow or rate-limited since
// it's not an official API. For a small store this is normally fine; if
// message volume grows or reliability becomes an issue, the proper
// long-term option is Meta's official WhatsApp Business Cloud API, which
// requires business verification and more setup.
//
// One-time setup (the owner does this once):
//   1. Save this number as a contact: +34 644 59 71 67
//   2. Send it this exact WhatsApp message: "I allow callmebot to send me messages"
//   3. CallMeBot replies with an API key
//   4. Set CALLMEBOT_PHONE (the owner's WhatsApp number, no + or spaces,
//      e.g. 27835218666) and CALLMEBOT_APIKEY as env vars

async function notifyOwnerWhatsApp(message) {
  const phone = process.env.CALLMEBOT_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;

  if (!phone || !apikey) {
    console.log('WhatsApp notification skipped — CALLMEBOT_PHONE/CALLMEBOT_APIKEY not set.');
    return;
  }

  try {
    const url = `https://api.callmebot.com/whatsapp.php?phone=${phone}&text=${encodeURIComponent(
      message
    )}&apikey=${apikey}`;
    await fetch(url);
  } catch (err) {
    // Never let a notification failure break the order flow itself.
    console.error('WhatsApp notification failed:', err.message);
  }
}

module.exports = { notifyOwnerWhatsApp };
