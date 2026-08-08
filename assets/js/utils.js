// =========================================================================
// Shared contact-action helpers (phone / WhatsApp / email)
// Ported 1:1 from the original React utils (call.js, whatsapp.js, email.js)
// =========================================================================

export const PHONE_NUMBERS = {
  primary: "+919830770400",
  secondary: "+917044189887",
  office: "+919830770400",
  support: "+919830770400",
};

export const WHATSAPP_NUMBERS = {
  primary: "919830770400",
  secondary: "917044189887",
  office: "919830770400",
};

export const DEFAULT_MESSAGE = "Hi, I would like to talk with you";

export const EMAIL_ADDRESSES = {
  primary: "nswplsaha@yahoo.com",
  sales: "nswplsaha@yahoo.com",
  support: "nswplsaha@yahoo.com",
  info: "nswplsaha@yahoo.com",
};

export const EMAIL_TEMPLATES = {
  general: {
    subject: "Inquiry about Netai Stationery Products",
    body: "Hello,\n\nI would like to know more about your stationery products and services.\n\nThank you.",
  },
  bulk: {
    subject: "Bulk Order Inquiry",
    body: "Hello,\n\nI'm interested in placing a bulk order for stationery products. Please share your wholesale pricing and minimum order quantity.\n\nThank you.",
  },
  custom: {
    subject: "Custom Printing Inquiry",
    body: "Hello,\n\nI'm interested in custom printing services for notebooks/stationery. Please share details about your customization options and pricing.\n\nThank you.",
  },
};

export function makeCall(phoneNumber) {
  const number = phoneNumber || PHONE_NUMBERS.primary;
  const cleanNumber = number.replace(/[^\d+]/g, "");
  window.location.href = `tel:${cleanNumber}`;
}

export function openWhatsApp(phoneNumber, message) {
  const number = phoneNumber || WHATSAPP_NUMBERS.primary;
  const msg = message || DEFAULT_MESSAGE;
  const cleanNumber = number.replace(/\D/g, "");
  const encoded = encodeURIComponent(msg);
  window.open(`https://wa.me/${cleanNumber}?text=${encoded}`, "_blank");
}

export function inquireProduct(productName) {
  openWhatsApp(WHATSAPP_NUMBERS.primary, `Hi, I'm interested in "${productName}". Please share more details.`);
}

export function bulkOrderInquiryWA() {
  openWhatsApp(WHATSAPP_NUMBERS.primary, `Hi, I'm interested in placing a bulk order for stationery products. Please share your wholesale pricing and minimum order quantity.`);
}

export function customPrintingInquiryWA() {
  openWhatsApp(WHATSAPP_NUMBERS.primary, `Hi, I'm interested in custom printing services for notebooks/stationery. Please share details about your customization options and pricing.`);
}

export function openEmailClient(to, subject, body) {
  const emailTo = to || EMAIL_ADDRESSES.primary;
  let mailtoUrl = `mailto:${emailTo}`;
  const parts = [];
  if (subject) parts.push(`subject=${encodeURIComponent(subject)}`);
  if (body) parts.push(`body=${encodeURIComponent(body)}`);
  if (parts.length) mailtoUrl += `?${parts.join("&")}`;
  window.location.href = mailtoUrl;
}

export function generalInquiry() {
  const t = EMAIL_TEMPLATES.general;
  openEmailClient(EMAIL_ADDRESSES.primary, t.subject, t.body);
}

export function bulkOrderInquiryEmail() {
  const t = EMAIL_TEMPLATES.bulk;
  openEmailClient(EMAIL_ADDRESSES.primary, t.subject, t.body);
}

export function customPrintInquiryEmail() {
  const t = EMAIL_TEMPLATES.custom;
  openEmailClient(EMAIL_ADDRESSES.primary, t.subject, t.body);
}

// Expose on window too, so plain onclick="" attributes in HTML can call them
window.NSWPL = {
  makeCall,
  openWhatsApp,
  inquireProduct,
  bulkOrderInquiryWA,
  customPrintingInquiryWA,
  openEmailClient,
  generalInquiry,
  bulkOrderInquiryEmail,
  customPrintInquiryEmail,
  PHONE_NUMBERS,
  WHATSAPP_NUMBERS,
};
