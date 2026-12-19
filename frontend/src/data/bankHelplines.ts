/** Verified official 24x7 Indian bank fraud & toll-free helplines + UPI app dispute links.
 * Sourced from official bank/NPCI domains to help Golden Hour victims avoid fake Google-ad helplines.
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

export interface UpiAppDisputeEntry {
  app: string;
  helpline?: string;
  helplineTel?: string;
  note: string;
  url: string;
  host: string;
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
  {
    bank: "Bank of Baroda (BoB)",
    fraudNumber: "1800 5700",
    fraudTel: "18005700",
    generalNumber: "1800 5000",
    generalTel: "18005000",
    officialUrl: "https://www.bankofbaroda.bank.in",
    officialHost: "bankofbaroda.bank.in",
  },
  {
    bank: "Canara Bank",
    fraudNumber: "1800 1030",
    fraudTel: "18001030",
    generalNumber: "1800 1030",
    generalTel: "18001030",
    officialUrl: "https://canarabank.bank.in",
    officialHost: "canarabank.bank.in",
  },
  {
    bank: "Union Bank of India",
    fraudNumber: "1800 8333",
    fraudTel: "18008333",
    generalNumber: "1800 2333",
    generalTel: "18002333",
    officialUrl: "https://www.unionbankofindia.bank.in",
    officialHost: "unionbankofindia.bank.in",
  },
  {
    bank: "Indian Bank",
    fraudNumber: "1800 1700",
    fraudTel: "18001700",
    generalNumber: "1800 1700",
    generalTel: "18001700",
    officialUrl: "https://www.indianbank.bank.in",
    officialHost: "indianbank.bank.in",
  },
  {
    bank: "IDFC FIRST Bank",
    fraudNumber: "1800 10 888",
    fraudTel: "180010888",
    generalNumber: "1800 10 888",
    generalTel: "180010888",
    officialUrl: "https://www.idfcfirst.bank.in",
    officialHost: "idfcfirst.bank.in",
  },
  {
    bank: "IndusInd Bank",
    fraudNumber: "1860 267 7777",
    fraudTel: "18602677777",
    generalNumber: "1860 267 7777",
    generalTel: "18602677777",
    officialUrl: "https://www.indusind.bank.in",
    officialHost: "indusind.bank.in",
  },
  {
    bank: "YES BANK",
    fraudNumber: "1800 1200",
    fraudTel: "18001200",
    generalNumber: "1860 210 1200",
    generalTel: "18602101200",
    officialUrl: "https://www.yes.bank.in",
    officialHost: "yes.bank.in",
  },
  {
    bank: "Federal Bank",
    fraudNumber: "1800 425 1199",
    fraudTel: "18004251199",
    generalNumber: "1800 420 1199",
    generalTel: "18004201199",
    officialUrl: "https://www.federal.bank.in",
    officialHost: "federal.bank.in",
  },
];

export const OFFICIAL_UPI_DISPUTE_LINKS: UpiAppDisputeEntry[] = [
  {
    app: "NPCI DigiSaathi (24×7)",
    helpline: "14431 / 1800-891-3333",
    helplineTel: "14431",
    note: "Official 24×7 digital payments helpline by NPCI",
    url: "https://www.digisaathi.info",
    host: "digisaathi.info",
  },
  {
    app: "PhonePe Support",
    note: "History → select transaction → Report an issue",
    url: "https://support.phonepe.com/",
    host: "support.phonepe.com",
  },
  {
    app: "Paytm 24×7 Care",
    note: "24×7 Help & Support → select disputed payment",
    url: "https://paytm.com/care",
    host: "paytm.com/care",
  },
  {
    app: "Google Pay India Help",
    note: "Profile → Get help → Contact support",
    url: "https://support.google.com/pay/india",
    host: "support.google.com/pay/india",
  },
];
