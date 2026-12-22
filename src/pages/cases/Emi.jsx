import { useEffect, useRef } from 'react'
import NavBar from '../../components/nav/NavBar'
import CaseFooter from '../../components/case/CaseFooter'
import EmiLogic from '../../components/case/EmiLogic'
import CaseTile from '../../components/work/CaseTile'
import CaseIndex from '../../components/case/CaseIndex'
import { mountCaseMotion, mountCaseMotionPanel } from '../../components/case/caseMotion'
import { mountTypeLabels } from '../../components/case/typeLabels'
import { mountInfographicPanel } from '../../components/case/infographic'
import { heroTile, mountHeroPanel } from '../../components/case/heroZoom'
import {
  Section, Copy, Statement, Media, Details, Cards, Feature, Decision, usePhone,
} from '../../components/case/blocks'
import { TILES, LOOK, DEFAULT_BG, lookVars } from '../../components/work/tiles'
import { useNavHidden } from '../../lib/useNavHidden'
import '../../components/case/CaseStudy.css'

/**
 * EMI Card case study (2026-12-22): BharatPe's EMI Card for first time credit users, on Bolt's and FCI's blocks.
 * Copy is hers and locked, from the page "Case study: EMI Card (copy + UI)" in the EMI Figma file
 * (xxdNqb3mGfrOTgiYOiNQ1U, frame 40000056:108): she edits there, I carry it back. The screens for each clip
 * sit in rows beside it (40000056:263).
 * Clips and edge screens: clips/src/emi/ (Remotion), rendered by clips/render-emi.mjs to public/work/emi/.
 */

// the side index: one entry per {label} on the page
const SECTIONS = [
  { id: 'overview', label: 'overview' },
  { id: 'problem', label: 'problem' },
  { id: 'solution', label: 'solution' },
  { id: 'approach', label: 'my approach' },
  { id: 'design', label: 'design' },
  { id: 'decisions', label: 'decisions' },
  { id: 'outcome', label: 'outcome' },
  { id: 'reflections', label: 'reflections' },
]

const EMI = TILES.find(t => t.id === 'emi')

const NAV_HIDE_AFTER = 160  // the footer's top on phones, as Bolt's

function Emi() {
  const page = useRef(null)
  const hideLine = useRef(null)
  const heroFig = useRef(null)
  const phone = usePhone()
  const navHidden = useNavHidden(hideLine, { peek: true })

  useEffect(() => {
    const stop = mountCaseMotion(page.current)
    const q = new URLSearchParams(location.search)
    const panel = q.has('parallax') ? mountCaseMotionPanel() : null
    const unlabel = q.has('type') ? mountTypeLabels(page.current) : null
    const igPanel = q.has('infographic') ? mountInfographicPanel() : null
    const heroPanel = q.has('hero') ? mountHeroPanel(heroFig.current, ['emi-1', 'emi-2']) : null
    return () => { stop(); panel?.remove(); unlabel?.(); igPanel?.remove(); heroPanel?.remove() }
  }, [])

  return (
    <>
    <NavBar active="work" hidden={navHidden} />
    <main className="case-page" ref={page} style={lookVars(LOOK)}>
      <div className="cs-wrap">
        <CaseIndex sections={SECTIONS} />
        <article className="cs-main">

          {/* ---------- 1. hero and overview ---------- */}
          <Section id="overview">
            <header className="cs-hero" data-rise>
              <h1>End to end experience of BharatPe’s EMI Card for first time credit users</h1>
            </header>
            <figure className="cs-hero-visual" data-rise ref={heroFig}>
              {/* phones: the Work page tile as it is, as on Bolt */}
              <CaseTile tile={phone ? EMI : heroTile(EMI)} look={LOOK} bg={EMI.bg ?? DEFAULT_BG} />
            </figure>
            <Details items={[
              ['Role', 'Product design intern'],
              ['Industry', 'Fintech, consumer credit'],
              ['Project', '0 to 1 launch'],
            ]} />

            <Copy>
              <p className="cs-label">{'{overview}'}</p>
              <p>
                BharatPe’s EMI Card is a RuPay credit card, made with Unity Small Finance Bank. People spend on it
                through the month, and whatever they owe turns into EMIs on its own.
              </p>
              <p>
                BharatPe knows merchants and their market but this card brought a new kind of work: customer
                eligibility, video KYC, a physical card in the post, and bills and EMIs to manage every month after.
                It also had to sit beside a newly launched UPI experience without crowding it.
              </p>
            </Copy>
          </Section>

          {/* ---------- 2. the problem ---------- */}
          <Section id="problem" label="the problem" statement title="How do you earn the trust of someone who might be very new to credit cards?" />

          {/* ---------- 3. the solution ---------- */}
          <Section id="solution" label="the solution" title="A credit card that tells you where you stand">
            <Copy>
              <p>
                From applying to closing an EMI early, each screen answers one question: am I approved, can I use it
                yet, what do I owe, what happens if I tap this. The calculations stay underneath.
              </p>
            </Copy>
            <Media kind="phone" src="/work/emi/solution-tall.mp4" poster="/work/emi/solution-tall.webp" label="landing page, congratulations, auto EMI tenure, card on its way, virtual card activated, card home" caption="From applying to a working card home" />
          </Section>

          {/* ---------- 4. what made it challenging (no label, so no index entry) ---------- */}
          {/* INFOGRAPHIC: as Bolt's why cards (hers, 2026-12-22) */}
          <Section id="why" title="What made this challenging">
            <Cards numbered={false} items={[
              { ig: 'why1', title: 'No journey to benchmark', text: <>A new card has no <span style={{ whiteSpace: 'nowrap' }}>drop-offs</span> and no support tickets. Every decision started as a hypothesis.</> },
              { ig: 'why2', title: 'Unfamiliar credit terms', text: 'For a first time user, one confusing term is enough to leave, and not come back. We wanted to avoid this.' },
              { ig: 'why3', title: 'Confusing credit logic', text: 'Unpaid spends, bill dates and tenures decide every EMI. Using the card should be easy to understand for everyone.' },
            ]} />
          </Section>

          {/* ---------- 5. my approach ---------- */}
          <Section id="approach" label="my approach" title="One step at a time and upfront">
            <Copy>
              <p>
                I owned the onboarding, the card home, bills, and EMIs with their early closure. On card control,
                rewards, video KYC and the replacement card, I worked alongside a senior designer.
              </p>
              <p>
                I tested each hypothesis against the product logic and the PM’s feedback. Map the flow → find where
                it breaks → refine → repeat.
              </p>
            </Copy>
            {/* INFOGRAPHIC (animated): an amount slides, the bank's rule lights, the user's answer changes */}
            <EmiLogic />
          </Section>

          {/* ---------- 6. design ---------- */}
          {/* the question opens it, under the label (hers, 2026-12-22) */}
          <Section id="design" label="design">
            <div className="cs-brief">
              <Statement>
                So, what does someone with their first credit card need to feel confident at this exact moment?
              </Statement>
              <Copy>
                <p>
                  I worked within Shoonya, BharatPe’s design system, while it was still being built. Where a component
                  was missing, I designed it and flagged it for the system.
                </p>
              </Copy>
            </div>
            <div className="cs-features">
              <Feature title="Onboarding" media={{ label: 'all eight steps, ending on the tick', src: '/work/emi/onboarding-tall.mp4', poster: '/work/emi/onboarding-tall.webp' }}>
                Asks for one thing at a time, in eight counted steps.
              </Feature>
              <Feature title="Card Home" media={{ label: 'card home, from the card to the control centre', src: '/work/emi/home-tall.mp4', poster: '/work/emi/home-tall.webp' }}>
                Transactions, EMIs and bills in one scroll, each with a “View all” for depth. The control centre keeps
                to three actions: Reward, Card Control and Pay now.
              </Feature>
              <Feature title="Bills" media={{ label: 'bill due, repayment, the coins line changing, pay', src: '/work/emi/bills-tall.mp4', poster: '/work/emi/bills-tall.webp' }}>
                Pay the bill, the full outstanding or a custom amount, and see the coins that choice earns before
                paying.
              </Feature>
              <Feature title="EMIs" media={{ label: 'active EMIs, one EMI opened, an instalment’s breakup', src: '/work/emi/emis-tall.mp4', poster: '/work/emi/emis-tall.webp' }}>
                Every instalment shows its amount and status: paid on time, paid late or upcoming.
              </Feature>
            </div>
          </Section>

          {/* ---------- 7. decisions ---------- */}
          <Section id="decisions" label="decisions">
            <Decision
              n={1}
              question="How do you make sure nobody meets a dead end?"
              answer="Every edge case we mapped got its own screen, with a clear next step."
              edges={[
                { title: 'Video KYC failed', media: 'video KYC failed screen', kind: 'phone', long: true, src: '/work/emi/vkyc-failed-long.webp', srcPhone: '/work/emi/vkyc-failed.webp', text: 'Says why, and lets you try again.' },
                { title: 'Aadhaar KYC expired', media: 'Aadhaar KYC expired screen', kind: 'phone', long: true, src: '/work/emi/aadhaar-expired-long.webp', srcPhone: '/work/emi/aadhaar-expired.webp', text: 'Asks you to verify Aadhaar again.' },
                { title: 'Left before video KYC', media: 'left before video KYC screen', kind: 'phone', long: true, src: '/work/emi/left-long.webp', srcPhone: '/work/emi/left.webp', text: 'Reminds you that finishing now saves restarting your eKYC.' },
              ]}
            >
              <Copy><p>In onboarding, a failed check never ends on an error. It says what happened and what to do next.</p></Copy>
            </Decision>

            <Decision
              n={2}
              question="How do you explain automatic EMIs before someone agrees to them?"
              answer="With the EMI stepper I designed. Under ₹1,000 is paid in full and up to ₹9,999 becomes 3 EMIs, so the stepper opens only from ₹10,000: they pick from 3 to 12 EMIs, with the rules on the same screen. The calculator is one tap away, to try an amount first."
              edges={[
                { media: 'picking the number of EMIs on the stepper', kind: 'phone', src: '/work/emi/stepper-tall.mp4', poster: '/work/emi/stepper-tall.webp' },
                { media: 'the calculator at ₹999, ₹6,000 and ₹60,000', kind: 'phone', src: '/work/emi/calculator-tall.mp4', poster: '/work/emi/calculator-tall.webp' },
              ]}
            />

            <Decision
              n={3}
              question="What can someone do with a card that hasn’t arrived?"
              answer="Shop online. The physical card takes 5 to 7 days, so the virtual one is activated first with a bill date and an OTP. The PIN, needed only for the physical card, can wait."
              edges={[
                { media: 'card on its way', kind: 'phone', src: '/work/emi/on-its-way-tall.mp4', poster: '/work/emi/on-its-way-tall.webp' },
                { media: 'virtual card activated', kind: 'phone', src: '/work/emi/activated-tall.mp4', poster: '/work/emi/activated-tall.webp' },
              ]}
            >
              <Copy><p>Same card, two states. Each has its own screen, so nobody has to guess which one they’re in.</p></Copy>
            </Decision>

            <Decision
              n={4}
              question="How do you let someone close an EMI early without regretting it?"
              answer="Show the cost before the button. The summary lists what’s left to pay, the interest they’ll save and the coins they’ll lose. Then one more screen asks if they’re sure."
              media={{ kind: 'phone', label: 'EMI details, foreclosure summary, are you sure, done', src: '/work/emi/foreclose-tall.mp4', poster: '/work/emi/foreclose-tall.webp' }}
              edges={[
                { title: 'Bill is pending', media: 'bill is pending screen', kind: 'phone', src: '/work/emi/bill-pending.webp', text: 'An unpaid bill comes first, so the screen offers to pay it right there.' },
                { title: 'Too close to the bill date', media: 'too close to the bill date screen', kind: 'phone', src: '/work/emi/too-close.webp', text: 'EMIs can’t be closed within 24 hours of billing. The screen says so, instead of failing.' },
              ]}
            />
          </Section>

          {/* ---------- 8. outcome: launch facts only, no numbers (hers) ---------- */}
          <Section id="outcome" label="outcome" title="Launched in August 2025">
            <Copy>
              <p>
                Unity Bank and BharatPe launched the card to the public on 28 August 2025, with the same promise:
                spends that turn into EMIs, up to 12 months.
              </p>
            </Copy>
          </Section>

          {/* ---------- 9. reflections ---------- */}
          <Section id="reflections" label="reflections">
            <Copy>
              <p>
                This was my first experience of owning flows on a product with no benchmark. With no data to lean on,
                every decision had to stand on the product logic and the PM’s view, and the work got more honest for
                it. Designing for people new to credit also changed where I start: with the words, the order they come
                in, and what happens when something goes wrong.
              </p>
            </Copy>
          </Section>
          <div ref={hideLine} className="nav-hide-line" style={{ '--after': `${NAV_HIDE_AFTER}px` }} aria-hidden="true" />
        </article>
      </div>

      <CaseFooter />
    </main>
    </>
  )
}

export default Emi
