export const CONTACT = {
  email: "career@jobsscope.in",
  /** Official JobsScope WhatsApp Channel: daily job updates. */
  whatsappChannel: "https://whatsapp.com/channel/0029Vb75EtpKmCPUnseiK218",
  /** Official JobsScope Telegram channel: new jobs posted automatically 3 times a day. */
  telegramChannel: "https://t.me/jobsscope_in",
  // Instagram, Facebook, LinkedIn, X and YouTube links are set in Admin → Settings
  // (stored in the site_settings table), so they can change without a code update.
} as const;

/**
 * The registered business that runs JobsScope and receives payments.
 * Shown on Contact, Terms, Refund and Service Delivery pages and in the footer.
 */
export const BUSINESS = {
  legalName: "DevgronixTech",
  product: "JobsScope is a product of DevgronixTech.",
  address: "Near MANUU, Weaker Section Colony, Gachibowli, Hyderabad, Telangana 500032, India",
  supportEmail: "admin@devgronix.in",
  phone: "+91 7070519128",
  phoneHref: "tel:+917070519128",
  supportHours: "Monday to Saturday, 10:00 AM to 6:00 PM IST",
} as const;
