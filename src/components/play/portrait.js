/*
 * Lavanya in crayon, after her About photo (long dark wavy hair with a middle part, a brown t-shirt, a warm
 * smile) and the Tux Paint self-portrait she sent (2026-12-17): waving, a hand-lettered "hi!", stars and
 * swirls round her. Drawn in a 1000 x 600 box; the window scales it to fit the canvas.
 * Crayon only, no dark outlines (hers, 2026-12-18: crayon and drawn lines together clashed); a shape gets
 * its edge from a slightly deeper crayon of its own colour. Slim, in proportion (hers: drawn too broad).
 * Each step is one thing a hand would draw, so the window can play them in order: it draws itself in front
 * of the visitor when the play page opens.
 */
import { stroke, fill, shape, smooth, curve, ellipse, starPts, spiralPts } from './crayon'

export const BOX = { w: 1000, h: 600 }

const SKIN = '#f3c7a5', SKIN_EDGE = '#e4a983'
const HAIR = '#3b2417', HAIR_LIGHT = '#6b4430'
const SHIRT = '#8b5a3c', SHIRT_EDGE = '#6b4430'
const FEATURE = '#4a2a1c'           // eyes, brows, smile: a dark brown crayon
const TEAL = '#46b2d7', TEAL_DARK = '#2f86a6'
const PINK = '#ff7ccf', LILAC = '#b892ff', YELLOW = '#ffd84a', BLUSH = '#ff9fc8'

const line = (pts, colour, size, opts = {}) => (ctx, r) => stroke(ctx, curve(pts, false, 10), { colour, size, rand: r, wobble: 0.7, ...opts })
const bounds = (pts) => pts.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [1e9, 1e9, -1e9, -1e9])
// a filled crayon shape, its edge gone over in a deeper crayon of the same colour
const blob = (pts, colour, size, edge) => (ctx, r) => {
  fill(ctx, smooth(pts), bounds(pts), { colour, size, rand: r })
  if (edge) stroke(ctx, curve(pts, true, 10), { colour: edge, size: size * 0.45, rand: r, wobble: 0.6 })
}
const dot = (x, y, rx, ry, colour, size) => (ctx, r) => fill(ctx, ellipse(x, y, rx, ry), [x - rx, y - ry, x + rx, y + ry], { colour, size, rand: r })

// the lettering sits 60 left of where it was drawn, clear of the waving hand
const left = (step) => (ctx, r) => { ctx.save(); ctx.translate(-60, 0); step(ctx, r); ctx.restore() }

const FACE = { cx: 731, cy: 250, rx: 68, ry: 90 }
// hair that falls behind her shoulders
const HAIR_BACK = [[640, 175], [670, 114], [731, 96], [792, 114], [822, 175], [836, 250], [842, 340], [852, 430], [838, 478], [796, 468], [731, 470], [666, 468], [624, 478], [610, 430], [620, 340], [626, 250]]
// narrow shoulders, a t-shirt that falls straight and runs off the bottom of the picture
const SHIRT_BODY = [[650, 390], [706, 370], [731, 378], [756, 370], [812, 390], [838, 434], [846, 660], [616, 660], [624, 434]]
const SLEEVE_R = [[812, 390], [840, 412], [856, 472], [834, 480], [826, 442]]
const SLEEVE_L = [[650, 390], [622, 410], [604, 458], [626, 470], [636, 438]]
const ARM_R = [[848, 466], [868, 530], [880, 600], [884, 640]]
const ARM = [[616, 462], [566, 476], [516, 466], [480, 424], [466, 376]]

export const STEPS = [
  // the hello, big and blocky in teal, like the hand-lettering in her reference
  left(line([[178, 150], [176, 240], [178, 330]], TEAL, 30)),
  left(line([[180, 262], [206, 228], [242, 224], [262, 252], [262, 330]], TEAL, 30)),
  left(line([[332, 240], [330, 290], [332, 330]], TEAL, 30)),
  left(dot(332, 190, 17, 17, TEAL, 10)),
  left(line([[408, 140], [404, 210], [400, 276]], TEAL, 32)),
  left(dot(400, 318, 18, 18, TEAL, 10)),
  left(line([[164, 352], [230, 346], [300, 352], [370, 346], [430, 352]], TEAL_DARK, 6)),

  // her: hair behind, neck, t-shirt
  blob(HAIR_BACK, HAIR, 12, null),
  line([[630, 300], [624, 400], [632, 462]], HAIR_LIGHT, 5),
  line([[832, 300], [840, 400], [832, 462]], HAIR_LIGHT, 5),
  blob([[710, 320], [752, 320], [756, 384], [706, 384]], SKIN, 10, SKIN_EDGE),
  blob(SHIRT_BODY, SHIRT, 12, SHIRT_EDGE),
  // the other arm, resting at her side and running off the picture (hers, 2026-12-18: it was missing)
  line(ARM_R, SKIN_EDGE, 30),
  line(ARM_R, SKIN, 24),
  blob(SLEEVE_R, SHIRT, 10, SHIRT_EDGE),
  line([[708, 374], [731, 390], [754, 374]], SHIRT_EDGE, 7),
  // the waving arm: from the sleeve, forearm up, an open hand
  line(ARM, SKIN_EDGE, 30),
  line(ARM, SKIN, 24),
  blob(SLEEVE_L, SHIRT, 10, SHIRT_EDGE),
  blob([[444, 394], [450, 358], [470, 348], [490, 358], [494, 394], [478, 412], [454, 412]], SKIN, 8, SKIN_EDGE),
  line([[452, 362], [446, 326]], SKIN, 11), line([[466, 354], [465, 314]], SKIN, 11),
  line([[480, 354], [484, 316]], SKIN, 11), line([[490, 362], [500, 334]], SKIN, 10),
  line([[448, 392], [426, 374]], SKIN, 11),
  // a few wave lines beside the hand
  line([[408, 306], [398, 334]], LILAC, 6), line([[418, 280], [400, 290]], LILAC, 6),

  // the face
  blob(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [FACE.cx + Math.cos(a) * FACE.rx, FACE.cy + Math.sin(a) * FACE.ry] }), SKIN, 10, SKIN_EDGE),
  // hair over the head, parted in the middle, framing the face
  blob([[666, 210], [676, 150], [704, 124], [731, 118], [736, 150], [714, 168], [692, 196], [680, 250], [670, 300]], HAIR, 10, null),
  blob([[796, 210], [786, 150], [758, 124], [731, 118], [726, 150], [748, 168], [770, 196], [782, 250], [792, 300]], HAIR, 10, null),
  line([[674, 240], [662, 320], [652, 400], [644, 450]], HAIR, 18),
  line([[788, 240], [800, 320], [810, 400], [818, 450]], HAIR, 18),
  line([[731, 120], [731, 150]], HAIR_LIGHT, 4),
  // eyebrows, smiling eyes, nose, smile, blush, earrings
  line([[690, 212], [702, 206], [716, 210]], HAIR, 7), line([[746, 210], [760, 206], [772, 212]], HAIR, 7),
  line([[692, 246], [703, 238], [715, 246]], FEATURE, 7), line([[747, 246], [759, 238], [770, 246]], FEATURE, 7),
  line([[731, 260], [727, 278], [734, 282]], SKIN_EDGE, 6),
  line([[704, 302], [718, 314], [734, 316], [750, 312], [760, 300]], FEATURE, 7),
  dot(694, 284, 13, 9, BLUSH, 6), dot(768, 284, 13, 9, BLUSH, 6),
  dot(664, 280, 6, 6, YELLOW, 4), dot(798, 280, 6, 6, YELLOW, 4),

  // stars and swirls round her
  (ctx, r) => shape(ctx, starPts(570, 168, 26, 12, 0.2), { colour: LILAC, size: 6, rand: r }),
  (ctx, r) => shape(ctx, starPts(902, 150, 30, 13, -0.15), { colour: YELLOW, size: 6, rand: r }),
  (ctx, r) => shape(ctx, starPts(300, 450, 22, 10, 0.3), { colour: PINK, size: 5, rand: r }),
  (ctx, r) => shape(ctx, starPts(948, 300, 18, 8, 0.1), { colour: PINK, size: 5, rand: r }),
  (ctx, r) => stroke(ctx, spiralPts(556, 300, 26, 2.2), { colour: TEAL, size: 6, rand: r, wobble: 0.6 }),
  (ctx, r) => stroke(ctx, spiralPts(150, 470, 22, 2.2), { colour: LILAC, size: 6, rand: r, wobble: 0.6 }),
  (ctx, r) => shape(ctx, starPts(470, 160, 14, 6, 0), { colour: TEAL, size: 4, rand: r }),
]
