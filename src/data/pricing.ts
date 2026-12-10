import { planById, type PlanId } from './plans';

export interface Province {
  code: string;
  name: string;
  taxLabel: string;
  rate: number;
  shipping: number;
  arrival: string; // December box arrival window
  janArrival: string;
  city: string; // example city for copy
}

// Example rates only: this is a concept prototype.
export const PROVINCES: Province[] = [
  { code: 'AB', name: 'Alberta', taxLabel: 'GST', rate: 0.05, shipping: 15, arrival: 'December 18–31', janArrival: 'January 20–29', city: 'Calgary' },
  { code: 'BC', name: 'British Columbia', taxLabel: 'GST', rate: 0.05, shipping: 15, arrival: 'December 19–31', janArrival: 'January 21–30', city: 'Vancouver' },
  { code: 'MB', name: 'Manitoba', taxLabel: 'GST', rate: 0.05, shipping: 15, arrival: 'December 18–30', janArrival: 'January 20–29', city: 'Winnipeg' },
  { code: 'NB', name: 'New Brunswick', taxLabel: 'HST', rate: 0.15, shipping: 13, arrival: 'December 17–29', janArrival: 'January 19–28', city: 'Moncton' },
  { code: 'NL', name: 'Newfoundland and Labrador', taxLabel: 'HST', rate: 0.15, shipping: 15, arrival: 'December 18–31', janArrival: 'January 20–30', city: "St. John's" },
  { code: 'NS', name: 'Nova Scotia', taxLabel: 'HST', rate: 0.14, shipping: 13, arrival: 'December 17–29', janArrival: 'January 19–28', city: 'Halifax' },
  { code: 'ON', name: 'Ontario', taxLabel: 'HST', rate: 0.13, shipping: 13, arrival: 'December 17–29', janArrival: 'January 19–28', city: 'Toronto' },
  { code: 'PE', name: 'Prince Edward Island', taxLabel: 'HST', rate: 0.15, shipping: 13, arrival: 'December 17–30', janArrival: 'January 19–29', city: 'Charlottetown' },
  { code: 'QC', name: 'Québec', taxLabel: 'GST + QST', rate: 0.14975, shipping: 11, arrival: 'December 16–24', janArrival: 'January 17–24', city: 'Montréal' },
  { code: 'SK', name: 'Saskatchewan', taxLabel: 'GST', rate: 0.05, shipping: 15, arrival: 'December 18–30', janArrival: 'January 20–29', city: 'Saskatoon' },
  { code: 'NT', name: 'Northwest Territories', taxLabel: 'GST', rate: 0.05, shipping: 22, arrival: 'December 22 – January 8', janArrival: 'January 23 – February 6', city: 'Yellowknife' },
  { code: 'NU', name: 'Nunavut', taxLabel: 'GST', rate: 0.05, shipping: 24, arrival: 'December 23 – January 12', janArrival: 'January 24 – February 10', city: 'Iqaluit' },
  { code: 'YT', name: 'Yukon', taxLabel: 'GST', rate: 0.05, shipping: 22, arrival: 'December 22 – January 8', janArrival: 'January 23 – February 6', city: 'Whitehorse' },
];

export const provinceByCode = (code: string) => PROVINCES.find((p) => p.code === code);

const round = (n: number) => Math.round(n * 100) / 100;

export function quote(planId: PlanId, provinceCode: string) {
  const plan = planById(planId);
  const prov = provinceByCode(provinceCode) ?? provinceByCode('ON')!;
  const shipping = prov.shipping;
  const tax = round((plan.price + shipping) * prov.rate);
  const total = round(plan.price + shipping + tax);
  return { plan, prov, subtotal: plan.price, shipping, tax, total };
}

export const money = (n: number) => `$${n.toFixed(2)}`;
export const cad = (n: number) => `$${n.toFixed(2)} CAD`;

export const POSTAL_RE = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ -]?\d[ABCEGHJ-NPRSTV-Z]\d$/i;
export const formatPostal = (v: string) => {
  const s = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return s.length > 3 ? `${s.slice(0, 3)} ${s.slice(3)}` : s;
};

// First letter of a postal code → province (for a gentle mismatch hint)
const FSA: Record<string, string[]> = {
  A: ['NL'], B: ['NS'], C: ['PE'], E: ['NB'], G: ['QC'], H: ['QC'], J: ['QC'], K: ['ON'], L: ['ON'], M: ['ON'], N: ['ON'], P: ['ON'],
  R: ['MB'], S: ['SK'], T: ['AB'], V: ['BC'], X: ['NT', 'NU'], Y: ['YT'],
};
export const postalMatchesProvince = (postal: string, code: string) => {
  const first = postal.trim().charAt(0).toUpperCase();
  return !FSA[first] || FSA[first].includes(code);
};
