export const ITM_TRADING_PATH = "/itm-trading";
export const ITM_TRADING_TITLE = "ITM Trading & Metal Prices";
export const ITM_TRADING_DESCRIPTION = "Connect with ITM Trading Senior Analyst Stan Roberts and his team, request information, and follow gold, silver, platinum and palladium spot prices.";

// ITM supplied the County Post inquiry page and toll-free voice line on December 2, 2026.
export const itmTrading = {
  // Organization identity; use inquiryUrl for reader inquiries.
  url: "https://www.itmtrading.com/",
  inquiryUrl: "https://learn.itmtrading.com/countypost",
  // aboutUrl and iraUrl are unlinked for now at the sponsor's request (October 20, 2026); blogUrl since October 22, 2026.
  aboutUrl: "https://www.itmtrading.com/about?utm_source=countypost",
  productsUrl: "https://www.itmtrading.com/products?utm_source=countypost",
  strategyUrl: "https://www.itmtrading.com/strategy?utm_source=countypost",
  iraUrl: "https://www.itmtrading.com/ira?utm_source=countypost",
  blogUrl: "https://www.itmtrading.com/blog/?utm_source=countypost",
  title: "Senior Analyst",
  phone: "866-294-3487",
  phoneHref: "tel:+18662943487",
  smsHref: "sms:+16232087493",
  email: "stanr@itmtrading.com",
  emailHref: "mailto:stanr@itmtrading.com?subject=The%20County%20Post%20inquiry",
};

// Team emails supplied October 12, 2026.
export const stanTeam = [
  { name: "Fernando Grijalva", email: "fernando@itmtrading.com" },
  { name: "Keely Caul", email: "keelyc@itmtrading.com" },
  { name: "Nate Batiste", email: "nathanb@itmtrading.com" },
];

// Approved ITM videos, in the order supplied (updated October 14, 2026). Not shown for now at the
// sponsor's request (October 20, 2026); kept here so they can return.
export const itmVideoIds = ["40IAZ22a7Ec", "VNPjarwfJaw", "QZcVYmEJ9x4", "1CDpb0G3v2g"];

// "Learn About" topics for the Retirement accounts card, supplied by Stan Roberts (October 20, 2026).
export const iraTopics = [
  "Rolling Over Retirement Accounts to Precious Metals IRAs",
  "Benefits/Advantages of Holding Physical Metals",
  "Different Types of Metals",
  "Metals as Wealth Insurance",
  "Strategic Options in Metals",
  "How to Liquidate",
];

export const itmVideoTitles: Record<string, string> = {
  "40IAZ22a7Ec": "Bigger Than AIG: The AI Debt Secretly Buried in Your Insurance - Dan Oliver",
  "VNPjarwfJaw": "“The Biggest Financial Ambush Is Coming” (Why You’re Not Prepared)!",
};
