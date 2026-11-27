// Build the short plain-text order a shopkeeper sends to a supplier on WhatsApp.
// Why its own file: the exact words and the link rules are easy to read and to
// test here, without any screen or network code getting in the way.

// Turn the picked items into one short numbered line each.
// items: [{ name, quantity, unit }]
function buildItemsLine(items) {
  return items.map(function (item, index) {
    const unitPart = item.unit ? ' ' + item.unit : '';
    return (index + 1) + ') ' + item.name + ' - ' + item.quantity + unitPart;
  }).join(', ');
}

// The whole message, ready to paste into WhatsApp.
export function buildOrderMessage(shopName, items) {
  const itemsLine = buildItemsLine(items);
  return 'Namaste, order from ' + shopName + ': ' + itemsLine;
}

// Build the wa.me link.
// A 10-digit supplier phone goes straight to that number (WhatsApp needs the 91
// country code in front). Otherwise WhatsApp opens with no contact chosen, so the
// shopkeeper can pick one.
export function buildWhatsAppLink(phone, message) {
  const encodedText = encodeURIComponent(message);
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) {
    return 'https://wa.me/91' + digits + '?text=' + encodedText;
  }
  return 'https://wa.me/?text=' + encodedText;
}
