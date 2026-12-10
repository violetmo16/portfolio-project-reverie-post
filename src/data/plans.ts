export type PlanId = 'book' | 'audio' | 'deluxe';

export interface Plan {
  id: PlanId;
  name: string;
  shortName: string;
  price: number;
  blurb: string;
  checkoutBlurb: string;
  features: string[];
  checkoutFeatures: string[];
}

export const PLANS: Plan[] = [
  {
    id: 'book',
    name: 'Book Only',
    shortName: 'Book Only',
    price: 49,
    blurb: 'Our special hardcover, without the extras. The simplest way to subscribe.',
    checkoutBlurb: 'Just the story, no extra merchandise.',
    features: ['Special hardcover edition', 'The same monthly selection', 'Unlimited skips before the deadline'],
    checkoutFeatures: ['Monthly fantasy or sci-fi release', 'Exclusive hardcover edition', 'Unlimited skips before the deadline'],
  },
  {
    id: 'audio',
    name: 'Book + Audiobook + Art',
    shortName: 'Book + Audio + Art',
    price: 69,
    blurb: 'The hardcover, a licensed digital audiobook and a personalized art print.',
    checkoutBlurb: 'The story in print and audio, plus a personalized art print.',
    features: ['Everything in Book Only', 'Licensed digital audiobook', 'Personalized art print'],
    checkoutFeatures: ['Monthly fantasy or sci-fi release', 'Licensed digital audiobook', 'Personalized 5 × 7 in art print'],
  },
  {
    id: 'deluxe',
    name: 'Deluxe',
    shortName: 'Deluxe',
    price: 89,
    blurb: 'Everything in the previous plan, plus two or three themed reading accessories or gifts.',
    checkoutBlurb: 'The full experience, with themed extras in every box.',
    features: ['Everything in the previous plan', 'Two or three themed extras', 'Reading accessories or gifts'],
    checkoutFeatures: ['Everything in Book + Audiobook + Art', 'Two or three themed extras', 'Reading accessories or gifts'],
  },
];

export const planById = (id: PlanId) => PLANS.find((p) => p.id === id)!;

export const COMPARISON: { label: string; values: [string, string, string]; included: [boolean, boolean, boolean] | null }[] = [
  { label: 'Monthly special hardcover', values: ['Included', 'Included', 'Included'], included: [true, true, true] },
  { label: 'Licensed digital audiobook', values: ['Not included', 'Included', 'Included'], included: [false, true, true] },
  { label: 'Personalized 5 × 7 in art print', values: ['Not included', 'Included', 'Included'], included: [false, true, true] },
  { label: 'Themed extras', values: ['None', 'None', '2–3 items'], included: [false, false, true] },
  { label: 'Signed / edition features', values: ['Varies by book', 'Varies by book', 'Varies by book'], included: null },
];
