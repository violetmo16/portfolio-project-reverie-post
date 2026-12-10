import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PageHero, SupportCTA } from '../components/layout';
import { Glass, Glow, useHashScroll } from '../components/ui';

/* Example policies for the concept, condensed from the FAQ reference. Not legal text. */
const POLICIES: { id: string; title: string; intro: string; points: ReactNode[] }[] = [
  {
    id: 'shipping',
    title: 'Shipping & delivery',
    intro: 'Every box ships from Montréal to Canadian addresses.',
    points: [
      'Tracked shipping is $11 to $24 CAD depending on your province or territory, shown with estimated tax before checkout.',
      'Boxes leave during a published dispatch window: December 14–18 for the December pick.',
      'Tracking is emailed when your box leaves us. If the window changes, we’ll send a revised estimate.',
      'Holiday and remote-area delays are possible.',
    ],
  },
  {
    id: 'skip-cancel',
    title: 'Skipping, changing & cancelling',
    intro: 'Your subscription renews on the first of each month. Everything below is done online from My Subscription.',
    points: [
      'Skip any unpaid box before its deadline, 11:59 pm ET, with no fee and no limit. You can undo a skip before the same deadline, subject to availability.',
      'Change your plan before the deadline and it applies from your next unpaid box. Paid boxes stay as they are.',
      'Cancel before the renewal deadline to stop future charges. Boxes you’ve already paid for aren’t cancelled automatically.',
      'Changed your mind? Resume a cancelled subscription any time, with the same plan or a different one.',
    ],
  },
  {
    id: 'damaged-refunds',
    title: 'Damaged items & refunds',
    intro: 'If something goes wrong with a box, we’ll make it right.',
    points: [
      'Report damage within 14 days of delivery, with photos. We’ll replace the item if available, or refund it.',
      'If your parcel hasn’t arrived by the end of its delivery window, tell us and we’ll investigate.',
      'You can cancel a paid box that hasn’t shipped within 48 hours of payment. If dispatch is more than 30 days late, you can request a full refund.',
      'Paid, undamaged books aren’t eligible for change-of-mind refunds. Your statutory rights are unaffected.',
    ],
  },
  {
    id: 'terms',
    title: 'Terms & privacy',
    intro: 'The Reverie Post is a portfolio concept, not a real store.',
    points: [
      'No orders are placed and no payments are taken. Only the sample card works at checkout.',
      'Book titles are real; covers are concept artwork. Prices, dates, policies and member details are illustrative.',
      'Nothing you type is sent anywhere. Only your first name is kept, in this tab, until you close it or use “Reset demo”.',
      <>Questions about the project? <Link className="link" to="/contact">Get in touch</Link>.</>,
    ],
  },
];

export default function Policies() {
  useHashScroll();
  return (
    <main className="page">
      <PageHero
        img="/assets/policies-header.webp"
        position="center 45%"
        title="Our policies"
        text="Shipping, skips, refunds and the fine print, written plainly."
        meta="Example policies for this concept - December 2026"
      />

      <section className="section">
        <Glow color="pink" style={{ right: -160, top: 260, width: 480, height: 440 }} />
        <div className="container faq-layout">
          <aside className="page-nav">
            <h2 className="h2">On this page</h2>
            <nav aria-label="Policy sections">
              <ul>
                {POLICIES.map((p) => <li key={p.id}><a className="link" href={`#${p.id}`}>{p.title}</a></li>)}
              </ul>
            </nav>
          </aside>
          <div className="stack gap-24">
            {POLICIES.map((p) => (
              <Glass key={p.id} pad="m" className="policy anchor" id={p.id}>
                <h2 className="h3">{p.title}</h2>
                <p className="body muted">{p.intro}</p>
                <ul className="policy-list">{p.points.map((pt, i) => <li key={i}>{pt}</li>)}</ul>
              </Glass>
            ))}
          </div>
        </div>
      </section>

      <SupportCTA title="Something not covered here?" text="Send us a note and we’ll help you sort it out." />
    </main>
  );
}
