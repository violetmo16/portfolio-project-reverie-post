// Copy from FAQ_Reference.md (December 7, 2026 Figma pass). Concept-site copy, not final policy.
// Answers that pointed to pages this concept doesn't have (individual book pages) were rewritten; keep each answer identical wherever the same question appears.
export interface Faq { q: string; a: string; }

export const HOME_FAQS: Faq[] = [
  { q: 'What will I pay?', a: 'Plans start at $49 CAD. Shipping and applicable taxes are shown before confirmation; no import duties are charged to customers for domestic deliveries.' },
  // Copy fix: the Figma reference said "November's selection"; the current pick is December.
  { q: 'When will my box arrive?', a: "December's selection is scheduled to dispatch December 14–18. Your delivery estimate depends on your postal code and is shown separately on Our Plans." },
  { q: 'Can I skip a book?', a: "Yes. Skip any month before its deadline and you won't be charged for that selection. There is no skip limit." },
  { q: 'Can I cancel?', a: 'Yes, online. Cancel before the renewal cutoff to prevent the next charge. Already paid orders are handled under the refund policy.' },
  { q: 'What if my book is damaged or missing?', a: "For damage, contact support within 14 days of delivery with photos. We'll arrange a replacement when available or refund the affected item. If your parcel is missing, contact support so we can investigate and resolve it under our policy." },
  { q: 'Where can I find edition and production details?', a: 'Our Books shows the edition notes for each month’s pick before renewal. In the full service, every pick would also list confirmed specifications, print origin and artwork credits; for this concept, those details aren’t confirmed yet.' },
];

export const PLANS_FAQS: { group: string; items: Faq[] }[] = [
  {
    group: 'Your subscription',
    items: [
      { q: 'Can I switch plans?', a: 'Yes. Change your next unpaid box before its cutoff. You’ll see the revised total before confirming. Paid orders stay unchanged.' },
      { q: 'When am I charged?', a: 'Your first box is charged at signup. Future boxes renew on the first of the month, unless you skip or cancel before the cutoff. For this December selection, the next renewal is January 1, 2027, for January’s box.' },
      { q: 'Can I skip a box or cancel?', a: 'Skip any unpaid box by its stated deadline, 11:59 pm ET, with no charge and no limit. Undo a skip before the same deadline, subject to availability. Cancel online before the next renewal cutoff to stop future charges. Paid boxes are not automatically cancelled.' },
      { q: 'What if this month’s book isn’t for me?', a: 'Read the reveal and skip before the listed deadline. Paid, undamaged books aren’t eligible for change-of-mind refunds outside the stated cancellation window, subject to applicable rights.' },
    ],
  },
  {
    group: 'Delivery & returns',
    items: [
      { q: 'When will my box arrive?', a: 'Your estimate shows the expected dispatch and arrival windows for your address. Tracking is shared when your parcel dispatches. If the published window changes, we’ll notify you with a revised estimate. Holiday delays are possible.' },
      { q: 'What if something arrives damaged or goes missing?', a: 'Report damage within 14 days of delivery, or a missing parcel after its delivery window. We’ll replace it if available, or refund the affected item.' },
      { q: 'Can I get a refund?', a: 'Request cancellation of an unshipped paid box within 48 hours of payment. If dispatch is over 30 days late, request a full refund. Statutory rights remain unaffected.' },
    ],
  },
];

export const BOOKS_NOTES: Faq[] = [
  { q: 'About this concept edition', a: 'This is a design concept using a real published book. The illustrated cover is an AI-generated mockup, not the publisher’s cover. Special finishes, signatures, production partners and print origin are not confirmed.' },
  { q: 'Content notes', a: 'The story involves war and violence. Detailed content notes would be verified with the publisher before the monthly reveal; the prototype does not claim a complete content advisory.' },
];

export const CHECKOUT_FAQS: { group: string; link: { label: string; to: string }; items: Faq[] }[] = [
  {
    group: 'Your books',
    link: { label: 'Explore our books', to: '/books' },
    items: [
      { q: 'Can I choose my monthly book?', a: 'We curate one shared title each month across all plans. You can preview it before renewal and skip any pick that isn’t for you.' },
      { q: 'How will I know what’s coming?', a: 'Each pick is revealed on the first of the month, before your next renewal. Our Books also shows the upcoming teasers and the archive of past picks.' },
    ],
  },
  {
    group: 'Your subscription',
    link: { label: 'How subscriptions work', to: '/plans#faq' },
    items: [
      { q: 'Can I skip or cancel?', a: 'Yes. Skip any unpaid box with no limit, or cancel online before the stated billing deadline. Already paid orders follow our refund policy.' },
      { q: 'Can I change my plan later?', a: 'Of course. Choose a different tier from My Subscription before the next unpaid box’s deadline. You’ll see the new total before confirming.' },
    ],
  },
  {
    group: 'Delivery & returns',
    link: { label: 'Shipping & returns', to: '/policies#shipping' },
    items: [
      { q: 'Where do you ship, and how much does it cost?', a: 'We currently ship to Canadian addresses only. Enter your shipping address to see your shipping rate, estimated taxes and total before continuing to checkout.' },
      { q: 'When will my first box arrive?', a: 'Your estimated dispatch and delivery windows appear in your order summary once you enter your shipping address. We’ll share tracking when your box ships.' },
      { q: 'What if my book arrives damaged?', a: 'Contact us within 14 days of delivery. We’ll arrange a replacement if available, or a refund for the affected item.' },
    ],
  },
];

/* Full FAQ page: the reference answers regrouped by topic, duplicates merged. */
export const FAQ_PAGE: { id: string; group: string; items: Faq[] }[] = [
  {
    id: 'books',
    group: 'Your books',
    items: [
      { q: 'Can I choose my monthly book?', a: 'We curate one shared title each month across all plans. You can preview it before renewal and skip any pick that isn’t for you.' },
      { q: 'How will I know what’s coming?', a: 'Each pick is revealed on the first of the month, before your next renewal. Our Books also shows the upcoming teasers and the archive of past picks.' },
      { q: 'Where can I find edition and production details?', a: 'Our Books shows the edition notes for each month’s pick before renewal. In the full service, every pick would also list confirmed specifications, print origin and artwork credits; for this concept, those details aren’t confirmed yet.' },
      { q: 'About this concept edition', a: 'This is a design concept using real published books. The illustrated covers are concept mockups, not the publishers’ covers. Special finishes, signatures, production partners and print origin are not confirmed.' },
    ],
  },
  {
    id: 'billing',
    group: 'Plans & billing',
    items: [
      { q: 'What will I pay?', a: 'Plans start at $49 CAD a month. Shipping and applicable taxes are shown before you confirm, and no import duties are charged for domestic deliveries.' },
      { q: 'When am I charged?', a: 'Your first box is charged at signup. Future boxes renew on the first of the month, unless you skip or cancel before the cutoff. For the December selection, the next renewal is January 1, 2027.' },
      { q: 'Can I switch plans?', a: 'Yes. Change your next unpaid box from My Subscription before its cutoff. You’ll see the revised total before confirming, and paid orders stay unchanged.' },
    ],
  },
  {
    id: 'skips',
    group: 'Skipping & cancelling',
    items: [
      { q: 'Can I skip a book?', a: 'Yes. Skip any unpaid box by its deadline, 11:59 pm ET, with no charge and no limit. You can undo a skip before the same deadline, subject to availability.' },
      { q: 'Can I cancel?', a: 'Yes, online from My Subscription. Cancel before the renewal cutoff to stop future charges. Boxes you’ve already paid for aren’t cancelled automatically.' },
      { q: 'What if this month’s book isn’t for me?', a: 'Read the reveal and skip before the listed deadline. Paid, undamaged books aren’t eligible for change-of-mind refunds outside the cancellation window, subject to applicable rights.' },
    ],
  },
  {
    id: 'delivery',
    group: 'Delivery & returns',
    items: [
      { q: 'Where do you ship, and how much does it cost?', a: 'We currently ship to Canadian addresses only. Enter your postal code on Our Plans to see your shipping rate, estimated taxes and total before checkout.' },
      { q: 'When will my box arrive?', a: 'Boxes leave Montréal during the published dispatch window, December 14–18 for the December pick. Your estimate depends on your postal code, and tracking is shared when your parcel ships. Holiday delays are possible.' },
      { q: 'What if something arrives damaged or goes missing?', a: 'Report damage within 14 days of delivery with photos, or a missing parcel after its delivery window. We’ll replace it if available, or refund the affected item.' },
      { q: 'Can I get a refund?', a: 'You can cancel an unshipped paid box within 48 hours of payment. If dispatch is more than 30 days late, you can request a full refund. Your statutory rights are unaffected.' },
    ],
  },
];
