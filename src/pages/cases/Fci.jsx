import { useEffect, useRef } from 'react'
import NavBar from '../../components/nav/NavBar'
import CaseFooter from '../../components/case/CaseFooter'
import RoleChain from '../../components/case/RoleChain'
import { MileFlow, LockFlow } from '../../components/case/Flows'
import CaseTile from '../../components/work/CaseTile'
import CaseIndex from '../../components/case/CaseIndex'
import { mountCaseMotion, mountCaseMotionPanel } from '../../components/case/caseMotion'
import { mountTypeLabels } from '../../components/case/typeLabels'
import { mountInfographicPanel } from '../../components/case/infographic'
import { heroTile, mountHeroPanel } from '../../components/case/heroZoom'
import {
  Section, Copy, Statement, Media, Details, Cards, Insights, Compare, Feature, Decision, usePhone,
} from '../../components/case/blocks'
import { TILES, LOOK, DEFAULT_BG, lookVars } from '../../components/work/tiles'
import { useNavHidden } from '../../lib/useNavHidden'
import '../../components/case/CaseStudy.css'

/**
 * FCI case study (2026-11-23): the Gujarat government's food grain supply chain, built on Bolt's blocks.
 * Copy is hers, from the FCI Figma file's Copy page (xbIoO9VZGLZdgOopi6eXC0, frame 40004148:7): she edits
 * there, I carry it back. No outcome section (no data yet) and no Control Room (not finished work), hers.
 * The DSM's web screens show once, in decision 01 (and the solution clip).
 * Clips and infographics are placeholders until they're built: clips from her Figma "clip" sections with
 * the case-study-clips skill (Android phones; web screens on the Work tile's laptop), infographics animated
 * (the five roles lighting up in turn, grain flowing through the chain, the backend locks).
 */

// the side index: one entry per {label} on the page (hers, 2026-11-23)
const SECTIONS = [
  { id: 'overview', label: 'overview' },
  { id: 'problem', label: 'problem' },
  { id: 'solution', label: 'solution' },
  { id: 'research', label: 'research findings' },
  { id: 'approach', label: 'my approach' },
  { id: 'design', label: 'design' },
  { id: 'decisions', label: 'decisions' },
  { id: 'reflections', label: 'reflections' },
]

const FCI = TILES.find(t => t.id === 'fci')

const NAV_HIDE_AFTER = 160  // the footer's top on phones, as Bolt's

function Fci() {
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
    const heroPanel = q.has('hero') ? mountHeroPanel(heroFig.current, ['fci-1']) : null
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
              {/* phones: shorter, so it sets in three lines as on desktop (hers, 2026-12-06) */}
              <h1>Role based supply chain for {phone ? 'Gujarat’s' : 'Gujarat government’s'} food grain distribution</h1>
            </header>
            <figure className="cs-hero-visual" data-rise ref={heroFig}>
              {/* phones: the Work page tile as it is, as on Bolt */}
              <CaseTile tile={phone ? FCI : heroTile(FCI)} look={LOOK} bg={FCI.bg ?? DEFAULT_BG} />
            </figure>
            <Details items={[
              ['Role', 'Sole product designer'],
              ['Industry', 'Public Distribution & Logistics'],
              ['Project', 'Government Enterprise'],
            ]} />

            <Copy>
              <p className="cs-label">{'{overview}'}</p>
              <p>
                Government food grain leaves central godowns for Fair Price Shops across Gujarat, India where
                families with ration cards collect it. This platform runs that journey for Gujarat State Civil
                Supplies, from the assigned grains that start a delivery to the proof of delivery that closes it.
              </p>
              <p>
                Five stakeholders enable this chain. A District Supply Manager orders it, a Transporter assigns the
                truck, a Driver carries it, a Lifting Inspector checks it in at the godown gate and a Godown Manager
                signs for it. The District Supply Manager works from a desk. The rest are usually at gates, loading
                bays and on the road, with a phone in hand.
              </p>
            </Copy>
            {/* INFOGRAPHIC (animated, after Mavis Lo): plain on the page, no panel (hers). The Fair Price Shop is
                the destination, not a role */}
            <RoleChain
              label="The five roles in order: District Supply Manager, Transporter, Driver, Lifting Inspector, Godown Manager"
              roles={[
                { name: 'District Supply Manager', slot: 'role1', look: 'man' },
                { name: 'Transporter', slot: 'role2', look: 'man' },
                { name: 'Driver', slot: 'role3', look: 'man' },
                { name: 'Lifting Inspector', slot: 'role4', look: 'man' },
                { name: 'Godown Manager', slot: 'role5', look: 'man' },
              ]}
            />
          </Section>

          {/* ---------- 2. the problem ---------- */}
          <Section id="problem" label="the problem" statement title="When grain goes missing between a godown and a ration shop, who can prove what happened?" />

          {/* ---------- 3. the solution ---------- */}
          <Section id="solution" label="the solution" title="A system where every hand-off leaves a record">
            <Copy>
              <p>
                All stakeholders get their own app, which shows only the task they have to do. Tasks become
                operational only when the task before them is done and logged, so the record builds itself as the
                grain moves. Because of this record, fraud, misuse and manual coordination become trackable.
              </p>
            </Copy>
            <Media kind="wide" src="/work/fci/solution-wide.mp4" poster="/work/fci/solution-wide.webp" srcPhone="/work/fci/solution-tall.mp4" posterPhone="/work/fci/solution-tall.webp" label="clip: one Release Order travelling the chain, the DSM on web, then each role in turn on the phone, to the delivery at the Fair Price Shop" caption="One Release Order, from the DSM’s dashboard to the Fair Price Shop" />
          </Section>

          {/* ---------- 4. why it mattered (no label, so no index entry) ---------- */}
          {/* INFOGRAPHIC: as Bolt's why cards */}
          <Section id="why" title="Problems in the field">
            <Cards numbered={false} items={[
              { ig: 'why1', title: 'Misuse of GPS', text: 'Transporters detached GPS units and fitted them to other vehicles. The grain went one way, the map showed another.' },
              { ig: 'why2', title: 'Verbal Complaints', text: 'Problems with drivers, inspectors or transporters were reported by phone and fixed off the record.' },
              { ig: 'why3', title: 'Unreliable Proofs', text: 'Drivers uploaded photos at the start and end of a trip. Nothing checked whether they were real, recent or taken at the right place.' },
            ]} />
          </Section>

          {/* ---------- 5. research findings ---------- */}
          {/* INFOGRAPHIC: as Bolt's research cards; one source for all three (hers) */}
          <Section id="research" label="research findings">
            <Insights
              items={[
                { ig: 'insight1', text: 'No identification of vehicles was possible at all.' },
                { ig: 'insight2', text: 'During complaints, it was all verbal and never recorded.' },
                { ig: 'insight3', text: 'No real time sync existed for moving vehicles.' },
              ]}
              source="Synthesised from client meetings and walkthrough videos from the field"
            />
          </Section>

          {/* ---------- 6. my approach ---------- */}
          <Section id="approach" label="my approach" title="Accountability had to feel like part of the job">
            <Copy>
              <p>
                I was the only designer, and I sat in the client meetings where they walked us through how the chain
                really ran: on trust, familiarity and phone calls, and losing grain because of it.
              </p>
              <p>
                So I started with the roles as links in a chain. Each link unlocks the next only when its step is
                done and recorded.
              </p>
            </Copy>
            {/* INFOGRAPHIC (animated): the BRD's two overviews, first mile (DSM, Transporter, Driver, Lifting
                Inspector, Godown Manager) and last mile (Godown Manager, Transporter, Driver, to the Fair Price
                Shop), with grain flowing through them */}
            <MileFlow />
            <Compare
              left={{ ig: 'system', label: 'the system', title: 'Enforces every step', points: ['Next step locked until this one is logged', 'GPS checked before a vehicle moves', 'Every change needs an approval'] }}
              right={{ ig: 'interface', label: 'the interface', title: 'Feels like the job', points: ['Each person sees only their next task', 'The check sits inside the form', 'In their own language'] }}
            />
            <div className="cs-brief">
              <Statement>
                So, how do you make accountability feel natural for someone who rarely uses apps, is out in the field
                and against a clock?
              </Statement>
              <Copy>
                <p>I mapped the backend logic into flow diagrams with the developers. The system would do the enforcing.</p>
              </Copy>
            </div>
            {/* INFOGRAPHIC: the backend locks, one diagram: a failed GPS check goes to manual approval; a driver
                can't complete a trip before the proof of delivery is approved; a vehicle change is updated or
                cancelled back to the pending pool; "not delivered" needs a reason and a photo */}
            <LockFlow />
          </Section>

          {/* ---------- 7. design ---------- */}
          <Section id="design" label="design" title="Focused flows, one chain">
            <div className="cs-features">
              <Feature title="Transporter" media={{ src: '/work/fci/transporter-tall.mp4', poster: '/work/fci/transporter-tall.webp', label: 'phone clip: assigned RO, then assign vehicle and driver' }}>
                Assigns a vehicle and driver to each lifting target, and sees the vehicle’s GPS status before confirming.
              </Feature>
              <Feature title="Lifting Inspector" media={{ src: '/work/fci/li-tall.mp4', poster: '/work/fci/li-tall.webp', label: 'phone clip: vehicle gate-in, then the Transport Permit' }}>
                Checks each vehicle in at the godown gate, then issues its Transport Permit.
              </Feature>
              <Feature title="Driver" media={{ src: '/work/fci/driver-tall.mp4', poster: '/work/fci/driver-tall.webp', label: 'phone clip: the assigned trip, start to end' }}>
                Sees only their assigned trip, and starts and ends it in the app.
              </Feature>
              <Feature title="Godown Manager" media={{ src: '/work/fci/godown-tall.mp4', poster: '/work/fci/godown-tall.webp', label: 'phone clip: proof of delivery' }}>
                Confirms what arrived with an electronic proof of delivery. Only then can the driver close the trip.
              </Feature>
            </div>
            <Copy>
              <p>
                Transporters, Drivers and Godown Managers work both miles, so one switch moves them between first mile
                and last mile, with the same login and the same way of working.
              </p>
            </Copy>
          </Section>

          {/* ---------- 8. decisions ---------- */}
          <Section id="decisions" label="decisions">
            {/* one web clip on the Work tile's laptop: the dashboard, a file dragged and dropped, the RO details
                filling in, a second lifting target added by hand, the RO saved (hers, 2026-11-23) */}
            <Decision
              n={1}
              question="How do you make a high stakes document feel manageable?"
              answer="A two step drawer: Release Order details first, then lifting targets, each confirmed before the next. It opens over the RO dashboard, so the DSM never loses sight of what’s already moving."
              media={{ kind: 'wide', src: '/work/fci/dsm-wide.mp4', poster: '/work/fci/dsm-wide.webp', srcPhone: '/work/fci/dsm-tall.mp4', posterPhone: '/work/fci/dsm-tall.webp', label: 'web clip: drag and drop a file, the RO fills in, a second lifting target, save' }}
            >
              <Copy><p>One Release Order can carry several commodities, each its own lifting target.</p></Copy>
            </Decision>

            <Decision
              n={2}
              question="How do you stop GPS units moving between trucks?"
              answer="The GPS check sits inside the form. Enter a vehicle number and its tracker’s status shows right there, before the vehicle can be assigned or let through the gate."
              edges={[
                { src: '/work/fci/dec-transporter-tall.mp4', poster: '/work/fci/dec-transporter-tall.webp', media: 'phone clip: Transporter assigns a vehicle, GPS status: Working', kind: 'phone' },
                { src: '/work/fci/dec-li-tall.mp4', poster: '/work/fci/dec-li-tall.webp', media: 'phone clip: Lifting Inspector, vehicle gate-in', kind: 'phone' },
              ]}  // two clips side by side, as Bolt's decision 02
            >
              <Copy><p>Making the check visible made it part of the job. Hidden rules get ignored.</p></Copy>
            </Decision>
          </Section>

          {/* ---------- 9. reflections ---------- */}
          <Section id="reflections" label="reflections">
            <Copy>
              <p>
                This chain had run for years on trust and phone calls, and lost grain because it had no record. My job
                was to give it one without passing any of that weight on: five roles, GPS logic and approvals
                underneath, and on top, always the next obvious thing to do. Digitising a system this size, so that
                every move is tracked, was my first large scale project. Working with the backend team to frame the
                logic, set up lists for ease and close any loops left open was the highlight for me.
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

export default Fci
