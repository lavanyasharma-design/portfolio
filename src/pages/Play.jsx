import { useRef } from 'react'
import NavBar from '../components/nav/NavBar'
import PlayWindow, { warmPortrait } from '../components/play/PlayWindow'
import { useNavHidden } from '../lib/useNavHidden'
import './Play.css'

/*
 * The play page (/play, hers, 2026-12-17): a window in the manner of Tux Paint, a whimsical look at what
 * she does outside product design (PlayWindow.jsx). As wide as the home page’s top row, about 85% of the
 * screen tall; on an upright phone it lies on its side (Play.css). No footer for now (hers, 2026-12-18).
 */
function Play() {
  const hideLine = useRef(null)
  // as on the case studies: steps aside on any scroll down, back on a scroll up (a phone on its side
  // scrolls the window into view under it)
  const navHidden = useNavHidden(hideLine, { peek: true })
  return (
    <>
      <NavBar active="play" hidden={navHidden} />
      <main className="play-page">
        <div className="pl-stage">
          <PlayWindow />
          <div ref={hideLine} className="nav-hide-line" aria-hidden="true" />
        </div>
      </main>
    </>
  )
}

Play.warm = warmPortrait

export default Play
