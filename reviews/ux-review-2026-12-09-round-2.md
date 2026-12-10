# The Reverie Post: UX review, round 2 (December 9, 2026)

Reviewer: ux-reviewer agent. Build: local dev server (`reverie-dev`, http://localhost:5173). Main viewport 1440x1000, with spot checks at 1152x800 and 1920x1080. All six flows from the brief were walked again. I tested a new member (Sam Rivers, Montréal, then Calgary), a second new member to check behaviour after a refresh (Ana Lopez, Vancouver), and Maya. The demo state was saved first. It was restored through "Reset demo" and the Maya demo login: Maya signed in, active, Book Only, January not skipped. The restored storage matches the saved snapshot exactly. Note that the demo now stores its state in `sessionStorage`, not `localStorage`.

Contrast method. Text over hero art was measured by sampling the hero image under each text box, with the panel glass and top gradient composited in. Text on glass was measured by modelling the layers per point: page glows, glass fill, the card's inner lights (Gaussian blur) and the element's own backgrounds. Only the actual text runs were measured, using DOM Ranges. The pane's screenshots are too low-resolution for pixel reads, so I used them only to confirm visually.

## 1. Summary

This round fixed the data and trust problems that mattered most. A paid order keeps its total after an address change, and it explains why. The estimate carries into Subscribe. Checkout and Confirmation now state the next charge. Focus no longer drops to the page after skip, undo, cancel or resume. Every form now links its errors to its fields. Of the 25 earlier issues, **20 are fixed, 5 are partly fixed and none are still open**. The main new risk is pricing: on Our Plans, a member who has moved still sees the estimate for their old province, so it contradicts My Subscription. The other new risks come from the Azure accent. Azure nav links over the hero art fall below 4.5:1 on several pages, and the focus ring on inputs and selects is now a faint violet-to-Azure border swap. Azure itself passes on every in-page surface and stays distinguishable from violet in the step sequences. A smaller trust issue: the Maya demo login silently discards a subscription the visitor just created. No runtime errors came from this walkthrough, and layout holds from 1152 to 1920 px.

**New and remaining issues:** Critical 0 · High 0 · Medium 5 · Low 10 (15 total)

---

## 2. Status of the first review's issues

| # | First-review issue | Status | What I verified |
|---|---|---|---|
| 1 | Address change rewrites a paid order's total | **Fixed** | Sam paid $68.99 (QC), then moved to Calgary, AB. Your orders and View order still show $68.99 with "GST + QST $8.99", plus "Charged at checkout for delivery to Québec. Changing your address doesn't change what you paid…". The new monthly total ($88.20) appears only for future boxes. |
| 2 | Hero copy on glass below 4.5:1 | **Fixed** | Glass is now 0.55 with a text halo. On Plans, Books, About, Policies, FAQ, Contact and Subscribe, 0% of sampled pixels behind the intro or meta copy fall under 4.5:1. The lowest 5th percentile is 5.75:1 (Plans), and the meta lines are 5.8:1 or better. |
| 3 | Estimator total can mismatch the form | **Fixed** | Changing the province, or a mismatched postal code (BC + M5V 2T6), now dims the result and shows "This estimate is for Yukon. Press "Estimate shipping" to update it." (see new #11 on the dimmed contrast). |
| 4 | Territory dates show "January 8, 2026" | **Fixed** | Yukon now reads "Estimated arrival December 22 – January 8." with no wrong year. |
| 5 | Estimate not carried into Subscribe | **Fixed** | BC / V6B 1A1 prefills Subscribe, with "From your shipping estimate. Change it if the box is going elsewhere." The summary shows $67.20 straight away. |
| 6 | No next-charge date on Checkout / Confirmation | **Fixed** | Both screens show "Next charge Jan 1, 2027: $68.99 CAD · skip by Dec 30". The wording style is covered in new #8. |
| 7 | Maya demo login opens the wrong member; own password rejected | **Partly fixed** | The identity is now correct, and a self-created member can sign back in. However, choosing Maya silently deletes the visitor's own subscription. See new #2. |
| 8 | Focus drops to `<body>` after member actions | **Fixed** | After Skip → Escape, focus goes to "Undo skip". Undo goes to "Skip January", and Cancel → Escape goes to "Resume subscription". Contact's sent state focuses its heading. The login views (forgot, phone) autofocus their field. Escape on the account menu returns focus to the menu button. |
| 9 | Errors and hints not linked to fields | **Fixed** | `Field` now wires `aria-describedby` to the error or hint everywhere. Verified on Subscribe (province, password and phone hints), billing (all four fields → `c-billing-err`), Edit address, Edit email, login, forgot password, phone and Contact. |
| 10 | Plan-card accessible name ≠ visible label | **Fixed** | The names now start with the visible text: "Select this plan: Deluxe", "Resume with this plan: Book Only", "Selected - Book Only". |
| 11 | "Payment received December 5" before joining | **Fixed** | The date now follows `member.joined` (Maya: December 6; new member: December 9). |
| 12 | Home FAQ promises non-existent book pages | **Fixed** | Home and FAQ now share the corrected wording ("…for this concept, those details aren't confirmed yet"). |
| 13 | No page-change cue, no skip link | **Fixed** | Focus moves to the page H1 on each route change, and a "Skip to content" link is the first tab stop. |
| 14 | Cancelled member on Our Plans told box is "on its way" | **Fixed** | Cards read "Resume with this plan". The closing panel says "Your subscription is cancelled. Resume any time…", and resuming from a card opens "Pick up where you left off". The estimator still uses the wrong province for members (new #1). |
| 15 | Deadline and date wording varies | **Partly fixed** | The undo sentence is now aligned. "Available until December 30" is still on Home and Books, March's deadline is still 3 days before renewal (others are 2), and Policies states no rule. See new #8. |
| 16 | Checkout progress never reaches "Confirmed" | **Fixed** | Confirmation shows all three steps complete, with screen-reader "(completed)" text. |
| 17 | Hero shows paid plan; "Welcome back" for new members | **Partly fixed** | The meta now reads "Active - Book + Audiobook + Art from January - Member since December 9, 2026 (demo account)". "Welcome back, Sam." remains for a brand-new member, and the cancelled state has a new contradiction. See new #6. |
| 18 | Archive genre filters return nothing | **Fixed** | Empty genres are disabled as "(no picks yet)". |
| 19 | Edit email uses the native validation bubble | **Fixed** | `noValidate` now applies. "bad" shows the in-page error with `aria-invalid="true"`. |
| 20 | Contact sent state contradicts itself; sample ignores member | **Partly fixed** | The sample now uses the member's order and city. The heading still says "Your message has been sent", followed by "nothing was actually sent". See new #7. |
| 21 | FAQ group names not headings; "View details" in names | **Partly fixed** | On the FAQ page, groups are now H2 and `.acc-hint` is `aria-hidden`. The footer uses H3. The group labels in the Our Plans and Checkout FAQs are still `<span>`s. See new #10. |
| 22 | Account menu uses `role="menu"` without menu keys | **Fixed** | It is now a disclosure (`aria-expanded`, plain links), and Escape returns focus to the button. |
| 23 | 48-hour cancellation not offered | **Fixed** | Within 48 hours of payment, the Cancel review adds "Paid in the last 48 hours? … ask us to cancel it for a refund. Contact us". It is correctly hidden for Maya (paid December 6). |
| 24 | Testimonials not marked illustrative | **Fixed** | "Illustrative reader quotes for this concept." |
| 25 | Hero poster preloaded on every route | **Fixed** | The preload is now injected only on `/`, and no preload warning appeared in this session. |

**Summary:** 20 fixed · 5 partly fixed · 0 still open.

### Also verified from the change list

- **Demo card locked, one-line safety notice:** the card fields are read-only, prefilled with 4242… / 12 / 29 / 123, and the notice reads "Please use the demo card below. It isn't safe to enter real card details here." An invalid card can no longer be entered, which is the intended effect. See new #12 on how the fields look.
- **Demo login keeps only the first name:** after a refresh, storage holds only `first` and `province`. My Subscription then shows "Not kept after refresh (demo privacy)" for the address and email, which is clear and graceful.
- **Eyebrows removed from overlays and the 404 page:** none are passed to `Modal`, and the 404 page has none.
- **No em dashes in the copy:** none appear in visible strings.
- **Azure accent (#45B4FF / #A8DAFF):**
  - **Text inside pages:** every Azure text element on glass or solid surfaces measures 4.5:1 or better: labels, eyebrows, field labels, links, footer links, table headers, "View details", tertiary buttons (#A8DAFF ≥ 9:1, about 8.3:1 on the hover tint) and the `pill--cyan`. The two lowest are table headers on soft glass, at the threshold: "In every box" (Plans) at 4.48:1 and "Selection" (My Subscription) at 4.50:1. Both are part of new #5.
  - **Step numbers and colours:** black on Azure is 9.2:1, and black on violet (step 3) is 4.76:1.
  - **Azure vs violet:** ΔE is 76 (the old cyan gave 114) and luminance contrast is 1.94:1. Under protan, deutan and tritan simulation, ΔE stays between 34 and 43. Both read as blue for red-green colour blindness, but the steps also carry numbers, labels and "(completed)" text, so nothing depends on colour alone.
  - **Where Azure falls short:** text over the hero art (new #3) and the input focus ring (new #4).

---

## 3. New and remaining issues, ordered by importance

### 1. On Our Plans, a member who has moved sees a total for their old province, so it contradicts My Subscription
- **Severity:** Medium
- **Nature:** Content, Trust & clarity, Technical
- **Where:** Our Plans → "Know your total before you subscribe", signed in. `src/pages/Plans.tsx:16-17` (the form starts from `state.draft`), `:21` (`quote(member ? member.plan : state.draft.plan, state.draft.province)`), `:85` and `:121` (the intro also uses the draft)
- **Source:** Walkthrough, then code inspection
- **Evidence:**
  - Sam (Book + Audiobook + Art) moved from Montréal, QC to Calgary, AB with Edit address. My Subscription shows **$88.20 CAD / month** for Calgary.
  - Our Plans still shows "Book + Audiobook + Art - Montréal example … **$91.98 CAD / month**" and "Example pricing for a Montréal address". The form is prefilled with QC / H2X 1Y4.
  - The plan follows the member, but the province follows the checkout draft, which Edit address never updates.
- **Why it matters:** "What will a box cost" is a core promise. A member checking costs after a move gets two different monthly totals for the same plan.
- **Suggested fix:** For members, start the estimator and the intro from `member.details.province` / `postal` (falling back to the draft), or have `updateDetails` also update `draft.province` / `draft.postal`.

### 2. "Fill demo login" silently deletes the subscription the visitor just created
- **Severity:** Medium
- **Nature:** Usability, Trust & clarity
- **Where:** Login overlay after subscribing as someone other than Maya. `src/state/demo.tsx:114-117` (`signIn('maya')` replaces any non-Maya member with `mayaMember()`), `src/components/LoginOverlay.tsx:57-58`
- **Source:** Walkthrough
- **Evidence:**
  - As Sam (subscribed in this session), I signed out. The overlay offered "Sign in as Sam, or as Maya (maya@example.com)". I chose "Fill demo login" → "Signed in as Maya, the demo member."
  - I signed out again. The hint now says only "Demo account: maya@example.com". Signing in as sam.r@example.com gives "That email and password don't match our records."
  - Sam's plan, skips and order are gone, with no warning.
- **Why it matters:** A reviewer comparing their own flow with Maya's loses their work with no way back except subscribing again. It reads as data loss, not as a demo shortcut. (Remaining part of round-1 #7.)
- **Suggested fix:** Keep both records (for example `member` and `demoMember`) and switch between them. Or, when a self-created member exists, add one line under the button: "Signing in as Maya replaces the subscription you created in this tab."

### 3. Azure nav links over the hero illustrations drop below 4.5:1 on several pages
- **Severity:** Medium
- **Nature:** Accessibility (WCAG 1.4.3), Visual consistency
- **Where:** Site header on inner pages with hero art. `src/styles/base.css:158` (`.nav a { color: var(--rp-cyan-400) }`), `:205` (the top gradient is only 0.35 and fades out by 30%). Same colour for "Sign in" (`.link`).
- **Source:** Contrast measurement (hero image pixels under each link box), then a visual check (FAQ: "Our Plans" sits on the crescent moon)
- **Evidence:** Share of pixels under the link below 4.5:1, with the 5th percentile in brackets:

  | Width | Page | Link | Below 4.5:1 (p5) |
  |---|---|---|---|
  | 1440 | About | "Our Plans" | 44.5% (2.79:1) |
  | 1440 | FAQ | "Our Plans" | 25% (1.17:1) |
  | 1440 | Contact | "Sign in" | 17.9% (2.24:1) |
  | 1440 | Contact | "Our Books" | 15.5% (1.10:1) |
  | 1440 | Policies | "Our Books" | 7.8% (2.50:1) |
  | 1920 | Contact | "Sign in" | 32.1% |
  | 1920 | Books | "Sign in" | 25.3% (2.85:1) |
  | 1920 | Policies | "Our Plans" | 18.1% (1.20:1) |

  - On the same pixels, the old cyan failed on about half as many (for example Contact "Sign in" 0.6% vs 32.1%), so the Azure change made this worse.
  - Over the moon, even lavender-50 fails, so a colour change alone won't fix it.
- **Why it matters:** These are the main navigation and the sign-in entry point. Low-vision readers lose letters where the links cross bright parts of the art.
- **Suggested fix:** **Design decision needed.** Options:
  - Give the nav the same treatment as `.hero-panel p`: a text-shadow halo, e.g. `0 1px 2px rgba(8,11,45,.85), 0 0 12px rgba(8,11,45,.7)`.
  - Or put the nav links on a small dark pill like the checkout `.steps` bar.
  - Or deepen the top of `.page-hero::after` to about 0.6 over the first 120 px.

### 4. Inputs and selects show focus only as a faint border-colour swap
- **Severity:** Medium
- **Nature:** Accessibility (WCAG 2.4.7; 1.4.11 for the indicator), Visual consistency
- **Where:** All text inputs and selects (Subscribe, Checkout billing, Plans estimator, Contact, login, Edit address and email). `src/styles/base.css:236` (`.input:focus { outline: none; border-color: var(--rp-cyan-400); box-shadow: 0 0 0 3px rgba(69,180,255,.2) }`)
- **Source:** Keyboard test (real Tab), computed styles, contrast calculation
- **Evidence:**
  - Buttons and links get a 2 px gold outline. Inputs get `outline: none`, and the border changes from violet #8854FF to Azure #45B4FF.
  - The two states differ by only **1.94:1** (with the old cyan it was 2.78:1), and the 3 px glow at 20% alpha is about 1.3:1 against the page.
  - In the pane, the focused "Province or territory" select was barely distinguishable from the unfocused postal field beside it. Selects have no text caret to help.
- **Why it matters:** Keyboard users filling in the address and payment forms can lose track of which field is active. Under red-green colour blindness, violet and Azure both read as blue.
- **Suggested fix:** **Design decision needed.** Keep the Azure border but add the system's focus outline, e.g. `.input:focus-visible { outline: 2px solid var(--rp-gold-400); outline-offset: 2px; }`. Or raise the glow to at least 3:1 (e.g. `0 0 0 3px rgba(69,180,255,.6)`).

### 5. Body text drops below 4.5:1 where it overlaps a glass card's inner light
- **Severity:** Medium
- **Nature:** Accessibility (WCAG 1.4.3)
- **Where:**
  - About, "A concept, made with care": the first paragraph over the **gold** light. `src/pages/About.tsx:17` (`lights="gold-violet"`, not soft)
  - Contact, the form's helper line over the **pink** light. `src/pages/Contact.tsx:99,114`
  - Our Books, "Example dispatch: December 14–18…" (`Books.tsx:57`), near the **Azure** light
  - Light rules: `src/styles/base.css:103-106`
- **Source:** Contrast measurement (layer model per text run), then a visual check (the gold light behind the start of the About paragraph is visible in a screenshot)
- **Evidence:**
  - About: "The Reverie Post is a fictional Canadian book…" (18 px, #BAC4E7) measures **3.2:1** at its first words. The background there is about rgb(111,95,90).
  - Contact: "Most questions are answered in the FAQ and our policies." (16 px) measures **2.9:1** at its start, and the H2 above it **4.4:1** at its left edge (it is large text, so it passes).
  - Books: the dispatch line measures **4.28:1**.
  - Two Azure table headers sit right at the threshold: "In every box" at 4.48:1 and "Selection" at 4.50:1.
- **Why it matters:** These are explanatory lines that readers need (what the project is, where to find answers, when the book ships).
- **Suggested fix:** **Design decision needed.** Use `soft` lights on cards that open with body copy (About, the Contact form). Alternatively, move the top-left light further out (e.g. `left: -140px; top: -120px`) or lower its opacity to about 0.35 on text-heavy cards.

### 6. My Subscription still greets new members with "Welcome back", and the cancelled state promises a January plan
- **Severity:** Low
- **Nature:** Content
- **Where:** `src/pages/Account.tsx:94` (title), `:96` (meta), `:161` and `:174` (sub-card)
- **Source:** Walkthrough
- **Evidence:**
  - Straight after checkout, the page title reads "Welcome back, Sam."
  - After a plan change and then Cancel, the hero reads "**Cancelled - Deluxe from January** - Member since December 9, 2026". The sub-card still shows "$114.98 CAD / month" and "Renews on the first of each month unless skipped or cancelled before the cutoff."
- **Why it matters:** These are small contradictions on the screen that confirms status. A cancelled member is told about a January plan they won't receive. (Remaining part of round-1 #17.)
- **Suggested fix:**
  - Use "Welcome, Sam." when `member.joined` is today.
  - When cancelled, drop "from January" from the meta and change the sub-card line to "If you resume: $114.98 CAD / month".

### 7. Contact's sent state still contradicts itself, and the sample message overrides the topic from "Report a problem"
- **Severity:** Low
- **Nature:** Content, Trust & clarity, Usability
- **Where:** `src/pages/Contact.tsx:102-104` (sent state), `:51-57` (`fillSample` always sets `topic: 'order'`), `src/components/member.tsx:262`
- **Source:** Walkthrough
- **Evidence:**
  - The sent state reads "Your message has been sent", then "Just a reminder: this is a demo, so nothing was actually sent."
  - From View order → "Report a problem", the form opens with the topic "A damaged or missing item" and order RP-DEMO-1209. "Use sample message" then switches the topic to "My order or delivery" and writes a shipping-time question.
  - "Report a problem" (topic: damaged) is also the only contact route from an order that is still "Preparing".
- **Suggested fix:**
  - Use a heading like "Message ready (demo)".
  - In `fillSample`, keep `f.topic` when it is already set, and choose the sample text by topic.
  - Label the order link "Ask about this order" with `topic=order`, or keep it as damaged once the order has shipped.

### 8. Deadline wording is still inconsistent across screens
- **Severity:** Low
- **Nature:** Content
- **Where:**
  - `src/pages/Home.tsx:139` and `src/pages/Books.tsx:51` ("Our December pick: Available until December 30")
  - `src/data/books.ts:60` (March "February 26")
  - `src/pages/Checkout.tsx:178` and `src/pages/Confirmation.tsx:36` ("Next charge Jan 1, 2027 … skip by Dec 30")
  - `src/pages/Policies.tsx:24` (no rule stated)
- **Source:** Cross-page comparison
- **Evidence:**
  - "Available until December 30" is still unexplained. It is the same date as the January skip deadline.
  - Skip deadlines are 2 days before renewal for January and February but 3 days for March.
  - The new next-charge line abbreviates "Jan 1" and "Dec 30" and drops "11:59 pm ET", while every other screen spells out "December 30, 2026, 11:59 pm ET".
- **Why it matters:** "When will I be charged and by when can I skip" is the promise the product leads with. (Remaining part of round-1 #15.)
- **Suggested fix:**
  - State the rule once in Policies ("Skip by 11:59 pm ET two days before renewal") and set March to February 27.
  - Reword the label to "Subscribe by December 30 for this book".
  - Use "Next charge: January 1, 2027, $68.99 CAD. Skip by December 30, 11:59 pm ET." (letting it wrap).

### 9. Login accepts any password of 4+ characters, and a short password gets the wrong error
- **Severity:** Low
- **Nature:** Usability, Content
- **Where:** `src/components/LoginOverlay.tsx:41-46`
- **Source:** Walkthrough, code inspection
- **Evidence:**
  - maya@example.com with "wrongpass" signs in (any 4+ characters works).
  - maya@example.com with "abc" gives "That email doesn't match the account you created. Use your sign-up email…", although the email does match.
  - The wrong-password state can't be demonstrated.
- **Suggested fix:**
  - Show "Enter your password (at least 4 characters)" when the email is known and the password is short.
  - To demo the error state, reject one documented wrong password, or say in the hint "Any password works in this demo".

### 10. Some section labels and groups are still not headings or fieldsets
- **Severity:** Low
- **Nature:** Accessibility (WCAG 1.3.1)
- **Where:**
  - `src/pages/Plans.tsx:138` and `src/components/checkout.tsx:38` (FAQ group names are `<span class="eyebrow">`)
  - `src/pages/Checkout.tsx:94,103,128,155` ("Express checkout", "Or pay with a card", "Billing address", "Delivering to" are spans)
  - `:129-136` (the two billing radios have no `fieldset` / `legend`)
- **Source:** Code inspection, confirmed in the DOM
- **Evidence:**
  - On Our Plans, the H3 questions "Can I switch plans?"… sit directly under the H2 "Before you turn the page", with no group heading.
  - The billing radios are announced without "Billing address" as their group name.
- **Why it matters:** This is the remaining part of round-1 #21. It matches the fix already made on the FAQ page.
- **Suggested fix:**
  - Change the two FAQ group spans to `<h3 className="eyebrow">` (with the questions as H4) or to H2, as on `/faq`.
  - Wrap the billing radios in `<fieldset><legend className="eyebrow">Billing address</legend>`.

### 11. The dimmed (out-of-date) estimate falls to about 3:1
- **Severity:** Low
- **Nature:** Accessibility (WCAG 1.4.3)
- **Where:** `src/styles/components.css:216` (`.estimate.is-stale … { opacity: 0.45 }`)
- **Source:** Contrast calculation
- **Evidence:** In the stale state, the muted lines ("Ships December 14–18. Estimated arrival…", plan and shipping labels) become about rgb(93,101,139) on the glass, which is about **3.0:1**. The note explaining the dimming is full contrast.
- **Suggested fix:** Use opacity 0.65 (muted text then stays at about 4.6:1), or strike through only the total and keep the other lines readable.

### 12. The locked demo card fields look editable
- **Severity:** Low
- **Nature:** Usability, Visual consistency
- **Where:** Checkout card fields. `src/pages/Checkout.tsx:40,70,108`, `src/styles/components.css:226`
- **Source:** Walkthrough, keyboard test
- **Evidence:**
  - The four read-only fields keep the same violet border and size as editable inputs, and each takes a tab stop. Only the text is slightly dimmer.
  - The notice asks people not to "enter real card details", but nothing can be entered at all. A visitor who clicks and types gets no response.
- **Suggested fix:** **Design decision needed** (component state). Options:
  - Show the card as one summary block ("Demo card 4242 4242 4242 4242 · 12 / 29 · CVC 123") instead of four fields.
  - Or give the locked state a dashed border plus "(demo card, fixed)" in the "Card number" label, and change the notice to "This demo uses a fixed sample card, so no card details are entered."

### 13. Pressing Enter in a Subscribe field does nothing
- **Severity:** Low
- **Nature:** Usability, Accessibility (keyboard)
- **Where:** `src/pages/Subscribe.tsx:95` (the form has no submit button inside it), `:168` ("Continue to checkout" is outside the form and calls `requestSubmit()`)
- **Source:** Keyboard test (real Enter key in "First name")
- **Evidence:** No submission, no validation and no feedback. A form with several fields and no submit button doesn't submit implicitly. Every other form on the site submits on Enter.
- **Suggested fix:** Give the form an id and make the aside button `<button type="submit" form="subscribe-form">`.

### 14. Update payment method always offers the card ending 4444, even when that's the current card
- **Severity:** Low
- **Nature:** Usability, Content
- **Where:** `src/components/member.tsx:338-347`
- **Source:** Walkthrough, code inspection
- **Evidence:** After switching to 4444, the dialog again says "Switch to another sample card" and offers "Demo card ending 4444". Saving gives "Payment method updated to demo card ending 4444."
- **Suggested fix:** Offer whichever sample card is not current (4242 ↔ 4444).

### 15. Copy polish: straight apostrophes, a repeated sentence, and a question the system can answer
- **Severity:** Low
- **Nature:** Content
- **Where:**
  - `src/pages/Home.tsx:125,146,158,204,255`, `src/data/faqs.ts:9,11` (straight apostrophes)
  - `src/pages/Confirmation.tsx:19,34` (repeated sentence)
  - `src/components/member.tsx:166` (48-hour line)
- **Source:** Code inspection, walkthrough
- **Evidence:**
  - The copy mixes straight and curly apostrophes. Straight ones appear in "isn't the reason", "Discover this month's book", "January's pick", "A few worlds we've visited", "There's always another world", "won't be charged" and "We'll arrange". Everywhere else uses ’.
  - Confirmation says "Your subscription is confirmed." in both the hero and the panel.
  - The Cancel review asks "Paid in the last 48 hours?", but it only appears when the member did.
- **Suggested fix:**
  - Switch to ’ throughout.
  - Drop the panel's repeat sentence.
  - Use "You paid less than 48 hours ago, so you can also ask us to cancel December's box for a refund."

---

## 4. What works well

- **Prices hold across every screen.** All totals I checked match `pricing.ts`:

  | Plan | Destination | Total |
  |---|---|---|
  | Book Only | Toronto | $70.06 |
  | Book Only | Whitehorse | $74.55 |
  | Book Only | Vancouver | $67.20 |
  | Book Only | Montréal | $68.99 |
  | Book + Audiobook + Art | Montréal | $91.98 |
  | Deluxe | Montréal | $114.98 |
  | Book + Audiobook + Art | Calgary | $88.20 |

  The paid receipt now stays fixed and explains itself.
- **Focus management is now solid.** Route changes focus the H1, there's a skip link, and overlays trap focus, close on Escape and return focus. When the trigger is replaced (Skip → Undo, Cancel → Resume), focus moves to the replacement.
- **Forms are consistently accessible.** Errors and hints are linked through one `Field` helper, invalid fields are marked individually, and Subscribe moves focus to the first error with a count banner.
- **Member flows are clear and reversible.** The cancelled-member path is coherent end to end: banner, schedule, Our Plans cards and the "Pick up where you left off" dialog. The 48-hour refund line appears only when it applies.
- **The privacy approach is visible and graceful.** After a refresh, only the first name and province remain, and the page says so ("Not kept after refresh (demo privacy)") instead of showing blanks.
- **Hero panels are readable on every page.** The Azure accent passes 4.5:1 everywhere inside the page and keeps enough separation from violet for the numbered steps.

## 5. Not checked

- **Screen-reader output** (VoiceOver/NVDA) wasn't run. Names, descriptions and announcements were checked through the DOM and keyboard only.
- **Home hero over the video:** the panel copy was checked visually on the poster frame only. I didn't sample frames, because the video is decoded from a blob and the page was in a hidden (throttled) pane for part of the session.
- **Exact glass contrast:** the layer model approximates `backdrop-filter` and the inner-light blur with a Gaussian and ignores the 80 px corner rounding. Values within about ±0.2 of 4.5:1 ("In every box" 4.48, "Selection" 4.50) should be confirmed with a pixel picker on a full-resolution screenshot.
- **Initial-load focus:** on a hard reload, focus jumps to the H1. This is React StrictMode running the effect twice in development. It didn't occur on in-app navigation, so I didn't report it, but it should be checked in the production build.
- **Console history:** `removeChild` / `createRoot` errors appear in the log from earlier sessions with hot-module reloads. None appeared during this walkthrough. Production behaviour wasn't tested.
- **Other environments:** Safari, Firefox, 200% zoom and Windows high-contrast mode weren't tested.
