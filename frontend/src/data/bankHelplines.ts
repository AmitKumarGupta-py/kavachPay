/** Verified official 24x7 Indian bank fraud & toll-free customer-care helplines.
 * Helps Golden Hour victims avoid Google-search fake customer-care scams.
 */

export interface BankHelplineEntry {
  bank: string;
  fraudNumber: string;
  fraudTel: string;
  generalNumber: string;
  generalTel: string;
  officialUrl: string;
  officialHost: string;
}

export const OFFICIAL_BANK_HELPLINES: BankHelplineEntry[] = [
  {
    bank: "State Bank of India (SBI)",
    fraudNumber: "1800 11 1109",
    fraudTel: "1800111109",
    generalNumber: "1800 1234",
    generalTel: "18001234",
    officialUrl: "https://sbi.co.in",
    officialHost: "sbi.co.in",
  },
  {
    bank: "HDFC Bank",
    fraudNumber: "1800 258 6161",
    fraudTel: "18002586161",
    generalNumber: "1800 1600",
    generalTel: "18001600",
    officialUrl: "https://www.hdfcbank.com",
    officialHost: "hdfcbank.com",
  },
  {
    bank: "ICICI Bank",
    fraudNumber: "1800 2662",
    fraudTel: "18002662",
    generalNumber: "1800 1080",
    generalTel: "18001080",
    officialUrl: "https://www.icicibank.com",
    officialHost: "icicibank.com",
  },
  {
    bank: "Axis Bank",
    fraudNumber: "1800 103 5577",
    fraudTel: "18001035577",
    generalNumber: "1800 209 5577",
    generalTel: "18002095577",
    officialUrl: "https://www.axisbank.com",
    officialHost: "axisbank.com",
  },
  {
    bank: "Punjab National Bank (PNB)",
    fraudNumber: "1800 180 2222",
    fraudTel: "18001802222",
    generalNumber: "1800 103 2222",
    generalTel: "18001032222",
    officialUrl: "https://www.pnbindia.in",
    officialHost: "pnbindia.in",
  },
  {
    bank: "Kotak Mahindra Bank",
    fraudNumber: "1800 209 0000",
    fraudTel: "18002090000",
    generalNumber: "1860 266 2666",
    generalTel: "18602662666",
    officialUrl: "https://www.kotak.com",
    officialHost: "kotak.com",
  },
];
