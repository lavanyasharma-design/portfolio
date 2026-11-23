import CaseTile from '../work/CaseTile'
import { TILES, LOOK, DEFAULT_BG } from '../work/tiles'
import { navigate } from '../../router'

/**
 * "More work" under every case study (back, hers 2026-11-23; dropped 2026-11-20): the three other case studies
 * in the Work page's order, starting after this one and wrapping round (on the 2nd: 3, 4, 1). A tile with a
 * case study opens it in-site; the others stay pictures until theirs exists.
 */
export default function MoreWork({ current }) {
  const i = TILES.findIndex(t => t.id === current)
  const next = [1, 2, 3].map(k => TILES[(i + k) % TILES.length])

  const open = e => {
    const a = e.target.closest('a[href]')
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return
    e.preventDefault()
    navigate(a.getAttribute('href'))
  }

  return (
    <div className="cs-wrap cs-after">
      <section className="cs-next" aria-label="More work">
        <h2 className="cs-more" data-rise>More work</h2>
        <div className="cs-next-cards" onClickCapture={open}>
          {next.map(t => (
            <div key={t.id} className="cs-next-card" data-rise>
              <CaseTile tile={t} look={LOOK} href={t.page} bg={t.bg ?? DEFAULT_BG} />
              <h3>{t.title}</h3>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
