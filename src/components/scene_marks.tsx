import { useEffect, useRef } from 'react'
import { markUsed, sceneHand, sceneSeen, useScenePointerStore } from '../store/scene_pointer_store'
import { NAV_GLIDE_MS, useWorkspace } from '../store/workspace_store'
import type { HandlesSeen } from '../lib/hole_handles'
import type { StartSeen } from '../lib/start_sight'
import { placedOf } from '../lib/stead_words'
import { useParticleStore } from '../store/particle_store'

// What the pointer is on, drawn over the scene in one layer that takes no pointer but the arrow's. The canvas tells
// where it drew each once a frame (sceneSeen), written straight to the SVG's own lengths and transforms: no React, no
// string, nothing allocated.
// - A ring on either hole's shadow, under a resting mouse or in the hand, heavier on the main hole's rim, where a drag
//   sizes it
// - The main hole's handles while the pointer is near it (hole_handles.ts): the spin's axis to its tip, the depth's
//   rail with its knob
// - The disc the flight begins in, its rim and its middle, while the start is placed or its rows move it (start_sight.ts)
// - Dashed guides through the frame's middle while a carried hole holds on to them
// - While the hole's centre is outside the window, an arrow at the frame's edge that points to it and frames it on a
//   press

// From the free frame's edges to the arrow's middle, CSS pixels
const ARROW_INSET = 28
// At its largest, a finger's, CSS pixels
const ARROW_HALF = 22
// Round the view's controls, CSS pixels
const ARROW_CLEAR = 8
// Half the ticks across the depth's rail, CSS pixels: the near end wider than the far, as a road that runs away from
// the eye
const NEAR_TICK = 6
const FAR_TICK = 2.5

function setLine (line: SVGLineElement, x1: number, y1: number, x2: number, y2: number) {
  line.x1.baseVal.value = x1
  line.y1.baseVal.value = y1
  line.x2.baseVal.value = x2
  line.y2.baseVal.value = y2
}
function setMiddle (circle: SVGCircleElement, x: number, y: number) {
  circle.cx.baseVal.value = x
  circle.cy.baseVal.value = y
}

function SceneMarks () {
  const ringRef = useRef<SVGGElement>(null)
  const secondRef = useRef<SVGGElement>(null)
  const handlesRef = useRef<SVGGElement>(null)
  const startRef = useRef<SVGGElement>(null)
  const guideAcrossRef = useRef<SVGGElement>(null)
  const guideDownRef = useRef<SVGGElement>(null)
  const arrowRef = useRef<SVGGElement>(null)
  const headRef = useRef<SVGGElement>(null)

  useEffect(() => {
    const ring = ringRef.current
    const second = secondRef.current
    const handles = handlesRef.current
    const start = startRef.current
    const arrow = arrowRef.current
    const head = headRef.current
    if (!ring || !second || !handles || !start || !arrow || !head) return
    const circles = [...ring.querySelectorAll('circle')]
    const secondCircles = [...second.querySelectorAll('circle')]
    const axisGroup = handles.querySelector<SVGGElement>('[data-handle="axis"]')
    const depthGroup = handles.querySelector<SVGGElement>('[data-handle="depth"]')
    const axisLines = [...handles.querySelectorAll<SVGLineElement>('[data-handle="axis"] line')]
    const axisKnobs = [...handles.querySelectorAll<SVGCircleElement>('[data-handle="axis"] circle')]
    const rails = [...handles.querySelectorAll<SVGLineElement>('[data-rail]')]
    const nearTicks = [...handles.querySelectorAll<SVGLineElement>('[data-tick="near"]')]
    const farTicks = [...handles.querySelectorAll<SVGLineElement>('[data-tick="far"]')]
    const depthKnobs = [...handles.querySelectorAll<SVGCircleElement>('[data-handle="depth"] circle')]
    const arrowAt = arrow.transform.baseVal.getItem(0)
    const headTurn = head.transform.baseVal.getItem(0)

    // What the arrow keeps inside (under the bar, between the stacks, above a phone's sheet) and the view's controls it
    // keeps clear of: measured when the window or the deck changes, never a frame
    const free = { left: 0, top: 0, right: 0, bottom: 0 }
    const nav = { left: 0, top: 0, right: 0, bottom: 0, there: false }
    const measure = () => {
      const width = window.innerWidth
      const height = window.innerHeight
      free.left = ARROW_INSET
      free.top = ARROW_INSET
      free.right = width - ARROW_INSET
      free.bottom = height - ARROW_INSET
      const bar = document.querySelector('[data-deck-bar]')?.getBoundingClientRect()
      if (bar && bar.height > 0) free.top = bar.bottom + ARROW_INSET
      for (const stack of document.querySelectorAll('[data-stack]')) {
        const rect = stack.getBoundingClientRect()
        if (rect.left < width / 2) free.left = Math.max(free.left, rect.right + ARROW_INSET)
        else free.right = Math.min(free.right, rect.left - ARROW_INSET)
      }
      const sheet = document.querySelector('[data-card-mode="sheet"]')?.getBoundingClientRect()
      if (sheet && sheet.height > 0) free.bottom = Math.min(free.bottom, sheet.top - ARROW_INSET)
      const cluster = document.querySelector('[data-scene-nav]')?.getBoundingClientRect()
      nav.there = Boolean(cluster && cluster.width > 0)
      if (cluster) {
        nav.left = cluster.left - ARROW_CLEAR - ARROW_HALF
        nav.top = cluster.top - ARROW_CLEAR - ARROW_HALF
        nav.right = cluster.right + ARROW_CLEAR + ARROW_HALF
        nav.bottom = cluster.bottom + ARROW_CLEAR + ARROW_HALF
      }
    }

    // As the canvas last told
    let holeX = 0
    let holeY = 0
    let holeRadius = 0
    let ringWanted = false
    let ringShown = false
    let arrowShown = false
    let arrowX = NaN
    let arrowY = NaN
    let arrowAngle = NaN
    let hiddenDeck = useWorkspace.getState().hidden

    const placeRing = () => {
      for (let index = 0; index < circles.length; index++) {
        const circle = circles[index]
        circle.cx.baseVal.value = holeX
        circle.cy.baseVal.value = holeY
        circle.r.baseVal.value = holeRadius
      }
    }
    const showRing = () => {
      const shown = ringWanted && holeRadius > 0
      if (shown !== ringShown) {
        ringShown = shown
        ring.style.display = shown ? '' : 'none'
      }
      if (shown) placeRing()
    }

    // The second hole's ring as the canvas last told it (across, down, its radius): an array, so a frame's telling
    // allocates no number
    const secondAt = new Float64Array(3)
    let secondWanted = false
    let secondShown = false
    const showSecond = () => {
      const shown = secondWanted && secondAt[2] > 0
      if (shown !== secondShown) {
        secondShown = shown
        second.style.display = shown ? '' : 'none'
      }
      if (!shown) return
      for (let index = 0; index < secondCircles.length; index++) {
        const circle = secondCircles[index]
        setMiddle(circle, secondAt[0], secondAt[1])
        circle.r.baseVal.value = secondAt[2]
      }
    }
    const seeSecond = (x: number, y: number, radius: number) => {
      if (x === secondAt[0] && y === secondAt[1] && radius === secondAt[2]) return
      secondAt[0] = x
      secondAt[1] = y
      secondAt[2] = radius
      if (secondWanted || secondShown) showSecond()
    }
    sceneSeen.second = seeSecond

    // The axis runs from the hole's middle to its tip, dashed and its tip hollow while the tip is the end away from the
    // camera; the rail from the field's near end to its far, a tick across each
    let handlesWanted = false
    let handlesShown = false
    let handlesLaid = false
    let axisFar = false
    let railShown = true
    let armShown = true
    // Last written: the hole's middle, the axis's tip; the rail's near end, its far end, the knob. A frame that moves
    // none writes nothing; the array takes its numbers unboxed
    const axisAt = new Float64Array(4)
    const railAt = new Float64Array(6)
    const showHandles = () => {
      const shown = handlesWanted && handlesLaid
      if (shown === handlesShown) return
      handlesShown = shown
      handles.style.display = shown ? '' : 'none'
    }
    const seeHandles = (seen: HandlesSeen) => {
      if (seen.arm > 0 !== armShown) {
        armShown = seen.arm > 0
        if (axisGroup) axisGroup.style.display = armShown ? '' : 'none'
      }
      if (seen.rail > 0 !== railShown) {
        railShown = seen.rail > 0
        if (depthGroup) depthGroup.style.display = railShown ? '' : 'none'
      }
      if (seen.x !== axisAt[0] || seen.y !== axisAt[1] || seen.tipX !== axisAt[2] || seen.tipY !== axisAt[3]) {
        axisAt[0] = seen.x
        axisAt[1] = seen.y
        axisAt[2] = seen.tipX
        axisAt[3] = seen.tipY
        for (let index = 0; index < axisLines.length; index++) setLine(axisLines[index], seen.x, seen.y, seen.tipX, seen.tipY)
        for (let index = 0; index < axisKnobs.length; index++) setMiddle(axisKnobs[index], seen.tipX, seen.tipY)
      }
      if (seen.far !== axisFar) {
        axisFar = seen.far
        if (axisFar) axisGroup?.setAttribute('data-far', '')
        else axisGroup?.removeAttribute('data-far')
      }
      if (seen.nearX !== railAt[0] || seen.nearY !== railAt[1] || seen.farX !== railAt[2] || seen.farY !== railAt[3]) {
        railAt[0] = seen.nearX
        railAt[1] = seen.nearY
        railAt[2] = seen.farX
        railAt[3] = seen.farY
        for (let index = 0; index < rails.length; index++) setLine(rails[index], seen.nearX, seen.nearY, seen.farX, seen.farY)
        // The rail's way turned a quarter
        const acrossX = -seen.wayY
        const acrossY = seen.wayX
        for (let index = 0; index < nearTicks.length; index++) {
          setLine(nearTicks[index], seen.nearX - acrossX * NEAR_TICK, seen.nearY - acrossY * NEAR_TICK, seen.nearX + acrossX * NEAR_TICK, seen.nearY + acrossY * NEAR_TICK)
        }
        for (let index = 0; index < farTicks.length; index++) {
          setLine(farTicks[index], seen.farX - acrossX * FAR_TICK, seen.farY - acrossY * FAR_TICK, seen.farX + acrossX * FAR_TICK, seen.farY + acrossY * FAR_TICK)
        }
      }
      if (seen.knobX !== railAt[4] || seen.knobY !== railAt[5]) {
        railAt[4] = seen.knobX
        railAt[5] = seen.knobY
        for (let index = 0; index < depthKnobs.length; index++) setMiddle(depthKnobs[index], seen.knobX, seen.knobY)
      }
      if (!handlesLaid) {
        handlesLaid = true
        showHandles()
      }
    }
    sceneSeen.handles = seeHandles

    // The start's disc: a unit circle taken to the ellipse the camera sees by one matrix, its line kept as wide by
    // `vector-effect`, and the knob of its middle, hollow at the frame's edge while that is outside the frame
    const startRims = [...start.querySelectorAll<SVGCircleElement>('[data-rim]')]
    const startKnobs = [...start.querySelectorAll<SVGCircleElement>('[data-handle="start"] circle')]
    const rimPlaces = startRims.map(rim => rim.transform.baseVal.getItem(0))
    const rimMatrix = rimPlaces[0].matrix
    const startAt = new Float64Array(7)
    let rimShown = true
    let startOff = false
    const seeStart = (seen: StartSeen, knobX: number, knobY: number, off: boolean) => {
      if (seen.whole !== rimShown) {
        rimShown = seen.whole
        for (const rim of startRims) rim.style.display = rimShown ? '' : 'none'
      }
      if (seen.whole && (seen.a !== startAt[0] || seen.b !== startAt[1] || seen.c !== startAt[2] || seen.rimX !== startAt[3] || seen.rimY !== startAt[4])) {
        startAt[0] = seen.a
        startAt[1] = seen.b
        startAt[2] = seen.c
        startAt[3] = seen.rimX
        startAt[4] = seen.rimY
        rimMatrix.a = seen.a
        rimMatrix.b = seen.b
        rimMatrix.c = 0
        rimMatrix.d = seen.c
        rimMatrix.e = seen.rimX
        rimMatrix.f = seen.rimY
        for (let index = 0; index < rimPlaces.length; index++) rimPlaces[index].setMatrix(rimMatrix)
      }
      if (knobX !== startAt[5] || knobY !== startAt[6]) {
        startAt[5] = knobX
        startAt[6] = knobY
        for (let index = 0; index < startKnobs.length; index++) setMiddle(startKnobs[index], knobX, knobY)
      }
      if (off !== startOff) {
        startOff = off
        if (off) start.setAttribute('data-off', '')
        else start.removeAttribute('data-off')
      }
    }
    sceneSeen.start = seeStart

    // Where the line from the free frame's middle to the hole meets its edge, moved off the view's controls along that
    // edge
    const placeArrow = () => {
      const middleX = (free.left + free.right) / 2
      const middleY = (free.top + free.bottom) / 2
      const awayX = holeX - middleX
      const awayY = holeY - middleY
      const reachX = awayX === 0 ? Infinity : ((awayX > 0 ? free.right : free.left) - middleX) / awayX
      const reachY = awayY === 0 ? Infinity : ((awayY > 0 ? free.bottom : free.top) - middleY) / awayY
      const share = Math.max(0, Math.min(reachX, reachY, 1))
      let x = middleX + awayX * share
      let y = middleY + awayY * share
      if (nav.there && x > nav.left && x < nav.right && y > nav.top && y < nav.bottom) {
        if (reachX <= reachY) y = nav.top - free.top > free.bottom - nav.bottom ? nav.top : nav.bottom
        else x = nav.left - free.left > free.right - nav.right ? nav.left : nav.right
      }
      x = Math.round(x)
      y = Math.round(y)
      const angle = Math.round(Math.atan2(awayY, awayX) * 180 / Math.PI)
      if (x !== arrowX || y !== arrowY) {
        arrowX = x
        arrowY = y
        arrowAt.setTranslate(x, y)
      }
      if (angle !== arrowAngle) {
        arrowAngle = angle
        headTurn.setRotate(angle, 0, 0)
      }
    }

    const seeHole = (x: number, y: number, radius: number) => {
      holeX = x
      holeY = y
      holeRadius = radius
      if (ringWanted) showRing()
      const outside = radius > 0 && !hiddenDeck && (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight)
      if (outside !== arrowShown) {
        arrowShown = outside
        if (outside) measure()
        arrow.style.display = outside ? '' : 'none'
        arrow.tabIndex = outside ? 0 : -1
      }
      if (outside) placeArrow()
    }
    sceneSeen.hole = seeHole

    // With the deck put away only what a hand holds shows (a carried hole's ring and guides, a dragged handle): the
    // picture is judged with nothing over it. A dragged handle shows alone, and the one the pointer is on is marked
    const guideAcross = guideAcrossRef.current
    const guideDown = guideDownRef.current
    const sync = () => {
      const { overHole, overEdge, carrying, second: onSecond, handles: handlesOn, start: startOn, handle, handling, snapX, snapY } = useScenePointerStore.getState()
      ringWanted = (carrying && !onSecond) || (!hiddenDeck && (overHole || overEdge))
      if (overEdge && !carrying) ring.setAttribute('data-heavy', '')
      else ring.removeAttribute('data-heavy')
      showRing()
      secondWanted = onSecond && (carrying || !hiddenDeck)
      showSecond()
      handlesWanted = handlesOn && (handling || !hiddenDeck)
      // Laid anew before they show again, where the hole then is
      if (!handlesOn) handlesLaid = false
      handles.dataset.hot = handle
      handles.dataset.held = handling ? handle : ''
      showHandles()
      start.style.display = startOn && (handling || !hiddenDeck) ? '' : 'none'
      start.dataset.hot = handle
      if (guideDown) guideDown.style.display = snapX ? '' : 'none'
      if (guideAcross) guideAcross.style.display = snapY ? '' : 'none'
    }
    sync()
    const unsubscribeHand = useScenePointerStore.subscribe((state, previous) => {
      if (state.overHole !== previous.overHole || state.overEdge !== previous.overEdge || state.carrying !== previous.carrying ||
        state.second !== previous.second || state.handles !== previous.handles || state.handle !== previous.handle ||
        state.handling !== previous.handling || state.start !== previous.start || state.snapX !== previous.snapX || state.snapY !== previous.snapY) sync()
    })
    const placeAnew = () => {
      measure()
      arrowX = NaN
      if (arrowShown) placeArrow()
    }
    const unsubscribeDeck = useWorkspace.subscribe((state, previous) => {
      hiddenDeck = state.hidden
      sync()
      if (!arrowShown) return
      requestAnimationFrame(placeAnew)
      // The view's controls may be on their way to another edge
      if (state.nav !== previous.nav) window.setTimeout(placeAnew, NAV_GLIDE_MS)
    })
    const handleResize = () => {
      measure()
      if (arrowShown) placeArrow()
    }
    window.addEventListener('resize', handleResize)
    measure()
    return () => {
      if (sceneSeen.hole === seeHole) delete sceneSeen.hole
      if (sceneSeen.second === seeSecond) delete sceneSeen.second
      if (sceneSeen.handles === seeHandles) delete sceneSeen.handles
      if (sceneSeen.start === seeStart) delete sceneSeen.start
      unsubscribeHand()
      unsubscribeDeck()
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  const name = useParticleStore(placedOf)
  const frame = () => {
    markUsed('frame')
    sceneHand.frameHole?.()
  }

  return (
    <svg className="scene-marks pointer-events-none fixed inset-0 z-20 size-full overflow-visible">
      <g ref={guideDownRef} aria-hidden="true" style={{ display: 'none' }}>
        <line x1="50%" y1="0" x2="50%" y2="100%" className="scene-mark-ground" />
        <line x1="50%" y1="0" x2="50%" y2="100%" className="scene-mark-ink scene-guide" />
      </g>
      <g ref={guideAcrossRef} aria-hidden="true" style={{ display: 'none' }}>
        <line x1="0" y1="50%" x2="100%" y2="50%" className="scene-mark-ground" />
        <line x1="0" y1="50%" x2="100%" y2="50%" className="scene-mark-ink scene-guide" />
      </g>
      <g ref={ringRef} aria-hidden="true" data-scene-ring="" style={{ display: 'none' }}>
        <circle className="scene-mark-ground" />
        <circle className="scene-mark-ink" />
      </g>
      <g ref={secondRef} aria-hidden="true" data-scene-ring="second" style={{ display: 'none' }}>
        <circle className="scene-mark-ground" />
        <circle className="scene-mark-ink" />
      </g>
      <g ref={startRef} aria-hidden="true" data-scene-start="" className="scene-start scene-handles" style={{ display: 'none' }}>
        <g data-handle="spread" className="scene-handle">
          <circle data-rim="" r="1" transform="matrix(1 0 0 1 0 0)" vectorEffect="non-scaling-stroke" className="scene-mark-ground" />
          <circle data-rim="" r="1" transform="matrix(1 0 0 1 0 0)" vectorEffect="non-scaling-stroke" className="scene-mark-ink" />
        </g>
        <g data-handle="start" className="scene-handle">
          <circle className="scene-knob-ground" />
          <circle className="scene-knob" />
        </g>
      </g>
      <g ref={handlesRef} aria-hidden="true" data-scene-handles="" className="scene-handles" style={{ display: 'none' }}>
        <g data-handle="depth" className="scene-handle">
          <line data-rail="" className="scene-mark-ground" />
          <line data-tick="near" className="scene-mark-ground" />
          <line data-tick="far" className="scene-mark-ground" />
          <line data-rail="" className="scene-mark-ink" />
          <line data-tick="near" className="scene-mark-ink" />
          <line data-tick="far" className="scene-mark-ink" />
          <circle className="scene-knob-ground" />
          <circle className="scene-knob" />
        </g>
        <g data-handle="axis" className="scene-handle">
          <line className="scene-mark-ground" />
          <line className="scene-mark-ink scene-axis" />
          <circle className="scene-knob-ground" />
          <circle className="scene-knob" />
        </g>
      </g>
      <g
        ref={arrowRef}
        role="button"
        tabIndex={-1}
        data-hole-arrow=""
        aria-label={`Frame the ${name}, now off the screen`}
        aria-keyshortcuts="F"
        transform="translate(0 0)"
        onClick={frame}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          frame()
        }}
        className="scene-arrow pointer-events-auto"
        style={{ display: 'none' }}
      >
        <title>{`The ${name} is off the screen: press to frame it (F)`}</title>
        <rect className="scene-arrow-focus" />
        <rect className="scene-arrow-box" />
        <g ref={headRef} transform="rotate(0)">
          <path d="M -6 0 H 6 M 1 -5 L 6 0 L 1 5" className="scene-arrow-head" />
        </g>
      </g>
    </svg>
  )
}

export default SceneMarks
