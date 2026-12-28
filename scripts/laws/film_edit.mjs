// A film changed by hand: what the film mode's timeline writes into a film's JSON (src/lib/film_timeline.ts), read
// back as every film is, through the planner, so a law holds what the film then does and not how its keys are
// written. Which film the page keeps, what it draws and what a press does is the page's own and is not held here.

export default function filmEdit ({ law }, m) {
  const { keepAt } = m.film_timeline
  const { planFilm } = m.film
  const { trackValue } = m.film_track

  // A film of twenty seconds from its settings and its tracks
  const filmOf = (settings = {}, tracks = undefined) => ({ duration: 20, fps: 60, size: '1080p', seed: 1, settings, ...(tracks ? { tracks } : {}) })
  const keep = (film, values, time) => keepAt(film, values, time, planFilm(film))
  const trackOf = (film, key) => planFilm(film).tracks.find(track => track.key === key)
  const valueAt = (film, key, time) => {
    const track = trackOf(film, key)
    return track ? trackValue(track, time) : planFilm(film).settings[key]
  }
  const text = value => JSON.stringify(value)

  law('A value kept at a second of a film that does not move that setting makes it move there: from the film\'s own value at 0 to the kept one at that second, and no further; kept at 0 it is the film\'s start and no lane', t => {
    const film = filmOf({ cameraZoom: 2 })
    const { next, kept, left } = keep(film, { cameraZoom: 5 }, 10)
    t.is('what it kept', text(kept), text(['cameraZoom']))
    t.is('what it left out', left.length, 0)
    t.is('keys of the lane', next.tracks.cameraZoom.length, 2)
    t.is('the zoom at 0', valueAt(next, 'cameraZoom', 0), 2)
    t.near('half the way at half the time', valueAt(next, 'cameraZoom', 5), 3.5, 1e-9)
    t.is('at the second it was kept', valueAt(next, 'cameraZoom', 10), 5)
    t.is('at the film\'s end', valueAt(next, 'cameraZoom', 20), 5)
    const start = keep(film, { cameraZoom: 5, ringEnabled: false }, 0).next
    t.is('kept at 0, the film starts there', planFilm(start).settings.cameraZoom, 5)
    t.is('and a switch as it was put', planFilm(start).settings.ringEnabled, false)
    t.is('lanes made for it', planFilm(start).tracks.length, 0)
  })

  law('A value kept where a lane stands is a key of that lane: added between its keys, or taken by the key that stands on that frame with its way of arriving; every other key stays as it was written', t => {
    const keys = [[0, 1], [8, 3, 'linear'], [16, 2]]
    const film = filmOf({}, { cameraZoom: keys })
    const added = keep(film, { cameraZoom: 6 }, 4).next
    t.is('added', text(added.tracks.cameraZoom), text([keys[0], [4, 6], keys[1], keys[2]]))
    const taken = keep(film, { cameraZoom: 6 }, 8.004).next
    t.is('taken by the key of that frame', text(taken.tracks.cameraZoom), text([keys[0], [8, 6, 'linear'], keys[2]]))
    const before = keep(filmOf({}, { cameraZoom: [[5, 2], [9, 4]] }), { cameraZoom: 3 }, 0).next
    t.is('at 0, before a lane\'s first key', text(before.tracks.cameraZoom), text([[0, 3], [5, 2], [9, 4]]))
  })

  // The camera's angle as it goes from second `from` to `to`, followed frame by frame with no jump taken for a turn:
  // where it ends, the most it goes in a frame, and the most it goes back
  const followed = (film, key, from, to) => {
    const track = trackOf(film, key)
    let last = trackValue(track, from)
    let angle = last
    let widest = 0
    let back = 0
    for (let frame = Math.round(from * 60) + 1; frame <= Math.round(to * 60); frame++) {
      const now = trackValue(track, frame / 60)
      const moved = ((now - last + 180) % 360 + 360) % 360 - 180
      angle += moved
      last = now
      widest = Math.max(widest, Math.abs(moved))
      back = Math.min(back, moved)
    }
    return { angle, widest, back }
  }

  law('A turn kept goes the way the hand went: from 170° by 40° it passes 180° and arrives at 210°, a frame never more than twice the turn\'s own pace, and not back round the other side; so does Elevation over the pole, a turn kept after it, and one of more than a whole turn', t => {
    for (const key of ['cameraYaw', 'cameraPitch']) {
      const film = filmOf({ [key]: 170 })
      const { next } = keep(film, { [key]: 210 }, 10)
      const way = followed(next, key, 0, 10)
      t.near(`${key}: where the turn arrives`, way.angle, 210, 1e-6)
      t.is('the farthest it goes back in a frame', way.back, 0)
      t.below('the most it turns in a frame', way.widest, 2.05 * 40 / 600)
      t.is('what the planner says of it', planFilm(next).notes.filter(note => note.key === key).length, 0)
      // The film stands at -150° there, and the hand turns 30° more
      const stands = valueAt(next, key, 15)
      t.near('the number the film stands at', stands, -150, 1e-6)
      const on = keep(next, { [key]: stands + 30 }, 15).next
      t.near('kept again, 30° on', followed(on, key, 10, 15).angle, -120, 1e-6)
      t.near('with the first turn as it was', followed(on, key, 0, 10).angle, 210, 1e-6)
      // Taken back below the half turn at the same second: the way across is gone with it
      const less = keep(next, { [key]: stands - 60 }, 10).next
      t.near('kept again at that second, 60° less', followed(less, key, 0, 10).angle, 150, 1e-6)
      t.is('two keys are left', less.tracks[key].length, 2)
    }
    const round = keep(filmOf({ cameraYaw: 0 }), { cameraYaw: -500 }, 10).next
    const way = followed(round, 'cameraYaw', 0, 10)
    t.near('more than a turn to the left', way.angle, -500, 1e-6)
    t.below('the most it turns in a frame', way.widest, 2.05 * 500 / 600)
    // A key after it keeps its place: from 190° the camera goes back to the 100° it had there
    const back = keep(filmOf({}, { cameraYaw: [[0, 0], [10, 90], [20, 100]] }), { cameraYaw: 190 }, 10).next
    t.near('up to 190°', followed(back, 'cameraYaw', 0, 10).angle, 190, 1e-6)
    t.near('and back to the next key, not on round', followed(back, 'cameraYaw', 10, 20).angle, -170 - 90, 1e-6)
    t.near('a turn kept at 0 is read inside the slider', planFilm(keep(filmOf({ cameraYaw: 170 }), { cameraYaw: 210 }, 0).next).settings.cameraYaw, -150, 1e-9)
  })

  law('A key of an angle that went past the half turn is moved, changed and taken out as the one key it is: the way across goes with it, at one pace on both sides, and the keys that carry it across are named as no keys of the hand\'s', t => {
    const { moveKey, changeKey, removeKey, readTimeline, carriersIn } = m.film_timeline
    const film = keep(filmOf({ cameraYaw: 170 }), { cameraYaw: 210 }, 10).next
    const plan = planFilm(film)
    const last = film.tracks.cameraYaw.length - 1
    t.is('keys drawn for the hand', film.tracks.cameraYaw.length - carriersIn(readTimeline(film, plan).lanes[0]).size, 2)
    const later = moveKey(film, 'cameraYaw', last, 16, plan)
    const way = followed(later, 'cameraYaw', 0, 16)
    t.near('moved to 16 s, where it arrives', way.angle, 210, 1e-6)
    t.below('the most it turns in a frame', way.widest, 2.05 * 40 / 960)
    t.near('given -120°, the short way from where it stood', followed(changeKey(film, 'cameraYaw', last, { value: -120 }), 'cameraYaw', 0, 10).angle, 240, 1e-6)
    t.is('taken out', text(removeKey(film, 'cameraYaw', last).tracks.cameraYaw), text([[0, 170]]))
  })

  law('What is kept is written as a film writes it, a number inside its slider\'s range, a switch true or false, a colour in hex, a choice by its name, words as they are, and the planner takes each with no word on it', t => {
    const film = filmOf()
    const { cameraZoom, titleEntrance } = m.simulation_specs.SIMULATION_SETTING_SPECS
    const { next, kept } = keep(film, { cameraZoom: 500, ringEnabled: false, whiteHoleColor: '#102030', titleEntrance: 2, titleText: 'After' }, 6)
    t.is('kept', kept.length, 5)
    const last = key => next.tracks[key][next.tracks[key].length - 1][1]
    t.is('a number past its range', last('cameraZoom'), cameraZoom.max)
    t.is('a switch', last('ringEnabled'), false)
    t.is('a colour', last('whiteHoleColor'), '#102030')
    t.is('a choice', last('titleEntrance'), 'Gathers from dust')
    t.is('words', last('titleText'), 'After')
    const plan = planFilm(next)
    t.is('notes of a number put in its place', plan.notes.filter(note => note.code === 'range' || note.code === 'step').length, 0)
    const entrance = plan.tracks.find(track => track.key === 'titleEntrance')
    t.is('the choice before', trackValue(entrance, 5.9), titleEntrance.default)
    t.is('and from its second on', trackValue(entrance, 6), 2)
  })

  law('A lane the film makes by itself, one that repeats and a setting no film moves are left as they are and named, and the rest is kept; the film a change was made from stays as it was, so taking the change back gives it', t => {
    const film = { ...filmOf({ cameraZoom: 2 }, { spinTilt: { keys: [[0, 0], [4, 20], [8, 0]], every: 8 } }), powers: { keys: [[0, 1e9], [10, 1e12]] } }
    const before = text(film)
    const palette = [{ r: 1, g: 2, b: 3, enabled: true, percent: 100 }]
    const { next, kept, left } = keep(film, { frameMetres: 3, spinTilt: 40, colorPalette: palette, cameraZoom: 4 }, 5)
    t.is('kept', text(kept), text(['cameraZoom']))
    t.is('left out, and why', text(left), text([{ key: 'frameMetres', why: 'made' }, { key: 'spinTilt', why: 'repeats' }, { key: 'colorPalette', why: 'still' }]))
    t.is('the lane that repeats', text(next.tracks.spinTilt), text(film.tracks.spinTilt))
    t.is('the film it was made from', text(film), before)
    t.is('the palette at 0 is the film\'s start', text(keep(filmOf(), { colorPalette: palette }, 0).next.settings.colorPalette), text(palette))
  })

  law('A key takes what its lane can hold: a value past an end is the end and told so, in the unit its setting\'s row writes and in the film alike; a second is read as m:ss with a frame told from the next, or as seconds, and one left empty or as it stood changes nothing', t => {
    const { changeKey, moveKey, readTimeline, secondText, typedSecond, typedValueOf } = m.film_timeline
    const film = { ...filmOf({}, { cameraZoom: [[0, 1], [10, 3]], cameraYaw: [[0, 0], [10, 40]] }), speed: [[0, 1], [5, 0.5]], fade: [[0, 1], [2, 0]] }
    const plan = planFilm(film)
    const lane = id => readTimeline(film, plan).lanes.find(entry => entry.id === id)
    const typed = (id, words) => { const read = typedValueOf(lane(id), words); return read && `${read.value}${read.past ? ' past' : ''}` }
    for (const [id, words, read] of [['cameraZoom', '500', '56 past'], ['cameraZoom', '2.5×', '2.5'], ['cameraZoom', '56', '56'], ['cameraYaw', '-200°', '-180 past'], ['cameraYaw', '12,5°', '13'],
      ['speed', '9', '4 past'], ['fade', '30%', '0.3'], ['cameraYaw', 'left', null], ['cameraYaw', ' ', null]]) t.is(`${id}, typed "${words}"`, typed(id, words), read)
    t.is('a zoom of 500 in the film', changeKey(film, 'cameraZoom', 1, { value: 500 }).tracks.cameraZoom[1][1], 56)
    t.is('a pace of 9', changeKey(film, 'speed', 1, { value: 9 }).speed[1][1], 4)
    for (const [fps, second, words] of [[60, 301 / 60, '0:05.017'], [60, 65, '1:05.000'], [60, 59.99999, '1:00.000'], [24, 1 / 24, '0:00.042'], [25, 1 / 25, '0:00.04'], [10, 0.1, '0:00.1']]) t.is(`${second} s at ${fps} a second`, secondText(second, fps), words)
    for (const [words, second] of [['0:05.017', 5.017], ['5.2', 5.2], ['5,2 s', 5.2], ['1:02.5', 62.5], ['', null], ['  ', null], ['soon', null], ['1:75', null]]) t.is(`"${words}" as a second`, typedSecond(words), second)
    // Every frame's own words, typed back, leave the key on its frame
    let moved = 0
    for (let frame = 1; frame < 600; frame++) {
      const stands = moveKey(film, 'cameraYaw', 1, frame / 60, plan)
      if (text(moveKey(stands, 'cameraYaw', 1, typedSecond(secondText(frame / 60, 60)), plan)) !== text(stands)) moved++
    }
    t.is('frames whose own words move the key', moved, 0)
  })

  law('A key dragged past its neighbour stands a frame before it, on the screen as in the film; between two keys with no frame left it stays, and the keys that carry an angle past the half turn are no neighbours', t => {
    const { carriersIn, keySecond, moveKey, readTimeline } = m.film_timeline
    const film = filmOf({}, { cameraZoom: [[0, 1], [5, 2], [8, 3]], cameraPitch: [[1, 0], [1.0167, 10], [1.0333, 20]] })
    const plan = planFilm(film)
    const lane = (id, of = film) => readTimeline(of, planFilm(of)).lanes.find(entry => entry.id === id)
    for (const [asked, stands] of [[12, 8 - 1 / 60], [-3, 1 / 60], [6.004, 6]]) {
      t.near(`dragged to ${asked} s, shown at`, keySecond(lane('cameraZoom'), 1, asked, plan), stands, 1e-4)
      t.is('and written there', moveKey(film, 'cameraZoom', 1, asked, plan).tracks.cameraZoom[1][0], keySecond(lane('cameraZoom'), 1, asked, plan))
    }
    t.is('the last key goes to the film\'s end', keySecond(lane('cameraZoom'), 2, 99, plan), 20)
    t.is('with no frame between its neighbours', keySecond(lane('cameraPitch'), 1, 4, plan), 1.0167)
    const turned = keep(filmOf({ cameraYaw: 170 }), { cameraYaw: 210 }, 10).next
    const yaw = lane('cameraYaw', turned)
    t.above('keys that carry the angle', carriersIn(yaw).size, 0)
    t.near('its last key goes back past them', keySecond(yaw, yaw.track.times.length - 1, 0.5, plan), 0.5, 1e-4)
  })

  law('Several keyframes go together by one time: as far as the first of them to meet a keyframe that stays, or the film\'s end, and those between them keep their distances; they are taken out together, a lane with its last one, and a lane is taken out whole however many it has', t => {
    const { moveBy, moveKeys, readTimeline, removeKeys, removeLane } = m.film_timeline
    const film = filmOf({}, { cameraZoom: [[0, 1], [5, 2, 'linear'], [8, 3]], blackHoleSpin: [[2, 0.1], [6, 0.6], [12, 0.2]] })
    const plan = planFilm(film)
    const lanes = readTimeline(film, plan).lanes
    const at = (lane, index) => ({ lane, index })
    const seconds = (of, id) => of.tracks[id].map(key => key[0]).join(' ')
    const two = [at('cameraZoom', 1), at('blackHoleSpin', 1)]
    // The one dragged is asked to stand at a second, and both go by what it goes
    for (const [asked, by, zoom, spin] of [[7, 2, '0 7 8', '2 8 12'], [7.004, 2, '0 7 8', '2 8 12'], [12, 2.98333, '0 7.9833 8', '2 8.9833 12'], [0, -3.98333, '0 1.0167 8', '2 2.0167 12']]) {
      const goes = moveBy(lanes, two, two[0], asked, plan)
      t.near(`asked to stand at ${asked} s, they go by`, goes, by, 1e-4)
      const moved = moveKeys(film, two, goes, plan)
      t.is('the one', seconds(moved, 'cameraZoom'), zoom)
      t.is('and the other', seconds(moved, 'blackHoleSpin'), spin)
    }
    const beside = [at('cameraZoom', 1), at('cameraZoom', 2)]
    t.is('two beside each other, to the film\'s end', seconds(moveKeys(film, beside, moveBy(lanes, beside, beside[0], 99, plan), plan), 'cameraZoom'), '0 17 20')
    t.is('their values and ways of arriving go with them', text(moveKeys(film, beside, 2, plan).tracks.cameraZoom), text([[0, 1], [7, 2, 'linear'], [10, 3]]))
    // A camera's angle past the half turn among them goes as the one keyframe it is
    const turned = keep(filmOf({ cameraYaw: 170 }, { cameraZoom: [[0, 1], [10, 3]] }), { cameraYaw: 210 }, 10).next
    const both = [at('cameraYaw', turned.tracks.cameraYaw.length - 1), at('cameraZoom', 1)]
    const later = moveKeys(turned, both, 5, planFilm(turned))
    t.near('an angle that went past the half turn, where it arrives', followed(later, 'cameraYaw', 0, 15).angle, 210, 1e-6)
    t.is('beside', seconds(later, 'cameraZoom'), '0 15')

    const less = removeKeys(film, [at('blackHoleSpin', 0), at('cameraZoom', 2), at('blackHoleSpin', 2), at('blackHoleSpin', 1)])
    t.is('taken out together', text(less.tracks), text({ cameraZoom: [[0, 1], [5, 2, 'linear']] }))
    const many = { ...filmOf({}, { cameraZoom: Array.from({ length: 900 }, (_, i) => [i / 60, 1 + i / 900]), cameraYaw: [[0, 5]] }), speed: 0.5 }
    t.is('a lane of 900 taken out', text(removeLane(many, 'cameraZoom').tracks), text({ cameraYaw: [[0, 5]] }))
    t.is('the film\'s pace, written as a number', 'speed' in removeLane(many, 'speed'), false)
    t.is('one that repeats', text(removeLane(filmOf({}, { spinTilt: { keys: [[0, 0], [4, 20], [8, 0]], every: 8 } }), 'spinTilt').tracks), text({}))
    t.is('the film it was taken from', many.tracks.cameraZoom.length, 900)
  })

  law('Keyframes copied are put at another second as they stood to each other, on the lanes they came from, with their values and ways of arriving: one that stands on that frame gives way, a lane gone since comes back with them, those past the film\'s end are left out and counted, and a turn of the camera goes the way it went', t => {
    const { clipText, copyKeys, pasteKeys, readClip } = m.film_timeline
    const film = { ...filmOf({ cameraZoom: 2 }, { cameraZoom: [[1, 1], [3, 2, 'linear'], [9, 3]], whiteHoleColor: [[2, '#102030'], [4, '#ffffff', 'hold']] }), speed: [[0, 1], [3, 0.5]] }
    const plan = planFilm(film)
    const picks = [{ lane: 'whiteHoleColor', index: 1 }, { lane: 'cameraZoom', index: 1 }, { lane: 'speed', index: 1 }]
    // As the clipboard carries them
    const clip = readClip(clipText(copyKeys(film, picks)))
    const put = pasteKeys(film, clip, 8, plan)
    t.is('the zoom', text(put.next.tracks.cameraZoom), text([[1, 1], [3, 2, 'linear'], [8, 2, 'linear'], [9, 3]]))
    t.is('the colour, a second after it as it was', text(put.next.tracks.whiteHoleColor), text([[2, '#102030'], [4, '#ffffff', 'hold'], [9, '#ffffff', 'hold']]))
    t.is('the film\'s pace', text(put.next.speed), text([[0, 1], [3, 0.5], [8, 0.5]]))
    t.is('picked then', put.picks.map(pick => `${pick.lane} ${pick.index}`).sort().join(', '), 'cameraZoom 2, speed 2, whiteHoleColor 2')
    t.is('left out', put.late, 0)
    t.is('on a frame where one stands', text(pasteKeys(film, clip, 9.004, plan).next.tracks.cameraZoom), text([[1, 1], [3, 2, 'linear'], [9, 2, 'linear']]))
    const late = pasteKeys(film, clip, 19.5, plan)
    t.is('with the film ending before one of them', late.late, 1)
    t.is('which is in no lane', late.next.tracks.whiteHoleColor.length, 2)
    const bare = filmOf({ cameraZoom: 2 })
    t.is('into a film with none of the lanes', text(pasteKeys(bare, clip, 5, planFilm(bare)).next.tracks), text({ whiteHoleColor: [[6, '#ffffff', 'hold']], cameraZoom: [[5, 2, 'linear']] }))
    t.is('the film they were copied from', text(film.tracks.cameraZoom.length), '3')

    const turned = keep(filmOf({ cameraYaw: 170 }), { cameraYaw: 210 }, 5).next
    const last = turned.tracks.cameraYaw.length - 1
    const turn = copyKeys(turned, [{ lane: 'cameraYaw', index: 0 }, { lane: 'cameraYaw', index: last }])
    const again = pasteKeys(bare, turn, 10, planFilm(bare)).next
    t.near('a turn from 170° to 210°, put at 10 s, arrives at', followed(again, 'cameraYaw', 10, 15).angle, 210, 1e-6)
    t.is('and does not go back', followed(again, 'cameraYaw', 10, 15).back, 0)

    for (const other of ['', 'a word', '{"duration": 20}', '{"keyframes": {"cameraZoom": [["soon", 1]]}}', '{"keyframes": {"noSuchSetting": [[0, 1]]}}', '{"keyframes": {}}']) t.is(`"${other}" as keyframes`, readClip(other), null)
    // A lane the film makes by itself takes none
    const made = { ...filmOf(), powers: { keys: [[0, 1e9], [10, 1e12]] } }
    let refused = ''
    try { pasteKeys(made, { frameMetres: [[0, 3]] }, 5, planFilm(made)) } catch (error) { refused = error.message }
    t.is('onto a lane the film makes by itself: refused', refused !== '', true)
  })

  law('A star system goes into a film as the list of its bodies, kept at a second or put into a key, and comes out of the key as a text that goes back in as the same bodies; a text that holds none is refused with what is wrong with it', t => {
    const { changeKey, clipText, copyKeys, readTimeline, valueInFilm } = m.film_timeline
    const { pastedSystem, readStarSystem } = m.star_system
    const pair = [{ name: 'Sun', heat: 5800 }, { name: 'Earth', closest: 6 }]
    const lone = [{ name: 'Sun', heat: 5800 }]
    const bodiesAt = (film, time) => {
      const { track } = readTimeline(film, planFilm(film)).lanes.find(lane => lane.id === 'starSystem')
      return readStarSystem(track.words[trackValue(track, time)]).map(body => body.name).join(' ')
    }
    const film = keep(filmOf({ starSystem: lone }), { starSystem: text(pair) }, 10).next
    t.is('kept over a film of the Sun alone', text(film.tracks.starSystem), text([[0, lone], [10, pair]]))
    t.is('before that second', bodiesAt(film, 9.9), 'Sun')
    t.is('from it on', bodiesAt(film, 10), 'Sun Earth')
    t.is('put into the first key', text(changeKey(film, 'starSystem', 0, { value: pair }).tracks.starSystem[0]), text([0, pair]))

    const [lane] = readTimeline(film, planFilm(film)).lanes
    const read = pastedSystem(text(valueInFilm(lane, lane.track.values[1])))
    t.is('a key\'s list pasted', read.system, text(pair))
    t.is('a key copied with the keyboard, pasted the same', pastedSystem(clipText(copyKeys(film, [{ lane: 'starSystem', index: 1 }]))).system, text(pair))
    t.is('no bodies are a system too, an empty one', pastedSystem('[]').system, '')
    const whyOf = words => pastedSystem(words).why
    const none = 'The clipboard holds no star system. Copy one from the menu of the Bodies row in Star System'
    for (const [name, words] of [['nothing', '  '], ['words', 'Earth'], ['a number', '5'], ['a film', '{"duration":5}'], ['another setting\'s keys', '{"keyframes":{"cameraZoom":[[0,2]]}}']]) t.is(`${name} pasted`, whyOf(words), none)
    t.is('a list with a slip in it', whyOf('[{"name":"Moon","round":"Earth"}]'), 'The list of bodies on the clipboard has a mistake: "Moon" goes round "Earth", which no body of the list is named. Correct it, or copy another')
  })

  law('A film saved with settings moved over it starts at each of them, written as a keyframe writes it, a star system as its list, and the lanes they had are gone; so does every film clip of a reel, and with nothing moved there is nothing to write', t => {
    const { bakedSource } = m.film_written
    const pair = [{ name: 'Sun', heat: 5800 }, { name: 'Earth', closest: 6 }]
    const film = filmOf({ cameraZoom: 2, bloomReach: 0.1 }, { starSystem: [[0, []], [10, [{ name: 'Sun', heat: 5800 }]]], spinTilt: [[0, 0], [8, 20]] })
    const before = text(film)
    const overrides = { starSystem: text(pair), titleEntrance: 2, cameraZoom: 5 }
    const baked = bakedSource('film', { source: film, overrides })
    t.is('its start', text(baked.settings), text({ cameraZoom: 5, bloomReach: 0.1, starSystem: pair, titleEntrance: 'Gathers from dust' }))
    t.is('its lanes', Object.keys(baked.tracks).join(), 'spinTilt')
    t.is('the zoom at its end', valueAt(baked, 'cameraZoom', 20), 5)
    t.is('the film it was made from', text(film), before)
    const reel = bakedSource('reel', { source: { clips: [{ film }, { film: 'another.json' }] }, overrides })
    t.is('a reel\'s clip', text(reel.clips[0].film), text(baked))
    t.is('and one that names a file', reel.clips[1].film, 'another.json')
    t.is('with nothing moved', bakedSource('film', { source: film, overrides: {} }), null)
  })

  // A film changed by hand as the page changes it (film_steps.ts), with a read that ends when it is told to and a run
  // of nudges that pauses when it is told to
  const handOn = source => {
    const { changeRead, filmEdits, stepBack, stepMade, stepOn } = m.film_steps
    // `overrides` are the settings moved in the deck, `reading` the film that comes of the change being read
    const hand = { source, overrides: {}, reading: null, steps: { history: [], ahead: [] }, reads: [], pause: () => {}, refused: [] }
    const standing = () => ({ source: hand.source, overrides: hand.overrides })
    const edits = filmEdits({
      film: () => ({ source: hand.source, plan: planFilm(hand.source) }),
      write: (made, label, done) => {
        hand.reading = changeRead(standing(), made, label).stands
        hand.reads.push(() => {
          const { step, stands } = changeRead(standing(), made, label)
          hand.steps = stepMade(hand.steps, step)
          Object.assign(hand, stands, { reading: null })
          done(true)
        })
      },
      refuse: words => hand.refused.push(words),
      later: act => { hand.pause = act; return () => { hand.pause = () => {} } }
    })
    const go = step => way => {
      const gone = step(hand.steps, standing())
      if (!gone) return null
      hand.steps = gone.steps
      hand.source = gone.to.source
      hand.overrides = gone.to.overrides
      return `${way} ${gone.to.label}`
    }
    const set = settings => {
      hand.steps = stepMade(hand.steps, { label: 'the setting', ...standing() })
      hand.overrides = { ...hand.overrides, ...settings }
    }
    // A step back or on whose film is still to be read: what it returns ends the read
    const slowly = step => () => {
      const before = standing()
      const { to, steps } = step(hand.steps, before)
      hand.steps = steps
      return () => {
        const read = m.film_steps.stepRead(steps, hand.steps, before, to, hand.overrides)
        hand.steps = read.steps
        Object.assign(hand, read.stands)
      }
    }
    return Object.assign(hand, { edits, set, backSlowly: slowly(stepBack), onSlowly: slowly(stepOn), back: go(stepBack), on: go(stepOn), read: () => hand.reads.shift()?.(), left: () => edits.asked(() => hand.reading ?? standing()) })
  }

  law('Changes made one after another before the first is read all stand, each made on the film the last one left; a run of nudges is one change to take back, a change that changes nothing is none, and what was taken back is put again until another change is made', t => {
    const { changeKey, moveKey, removeKey } = m.film_timeline
    const first = filmOf({}, { cameraZoom: [[0, 1], [10, 3]] })
    const hand = handOn(first)
    const move = (time, id = 'cameraZoom') => (source, plan) => ({ next: moveKey(source, id, 1, time, plan) })
    hand.edits.edit('the move', move(12))
    hand.edits.edit('the value', source => ({ next: changeKey(source, 'cameraZoom', 0, { value: 2 }) }))
    t.is('films being read at once', hand.reads.length, 1)
    hand.read(); hand.read()
    t.is('both changes', text(hand.source.tracks.cameraZoom), text([[0, 2], [12, 3]]))
    t.is('steps to take back', hand.steps.history.length, 2)

    for (let frame = 1; frame <= 30; frame++) hand.edits.gather('nudge', () => hand.edits.edit('the nudges', move(12 + frame / 60)))
    t.is('films read while the arrow is held', hand.reads.length, 0)
    hand.pause(); hand.read()
    t.is('where thirty nudges of a frame end', hand.source.tracks.cameraZoom[1][0], 12.5)
    t.is('the steps they make', hand.steps.history.length, 3)
    hand.edits.gather('nudge', () => hand.edits.edit('the nudge', move(13)))
    hand.edits.edit('the value', source => ({ next: changeKey(source, 'cameraZoom', 1, { value: 4 }) }))
    hand.read(); hand.read()
    t.is('a nudge not yet read goes before the change made after it', text(hand.source.tracks.cameraZoom[1]), text([13, 4]))
    let said = 'not told'
    hand.edits.edit('nothing', move(13), taken => { said = taken })
    t.is('a move to where the key stands is read', hand.reads.length, 0)
    t.is('and is told as no change', said, null)
    hand.edits.edit('of no lane', source => ({ next: removeKey(source, 'cameraYaw', 0) }), taken => { said = taken })
    t.is('a change the film cannot take is refused, not thrown', `${said} ${hand.refused.length}`, 'false 1')

    const last = text(hand.source)
    t.is('taken back', hand.back('back'), 'back the value')
    hand.back('back'); hand.back('back')
    t.is('the nudges went in one', hand.source.tracks.cameraZoom[1][0], 12)
    for (let left = 2; left > 0; left--) hand.back('back')
    t.is('all taken back', text(hand.source), text(first))
    t.is('and no more', hand.back('back'), null)
    for (let left = 5; left > 0; left--) hand.on('on')
    t.is('all put again', text(hand.source), last)
    hand.back('back')
    hand.edits.edit('another', move(5)); hand.read()
    t.is('after another change nothing is put again', hand.on('on'), null)
  })

  law('A film left in the middle of a run of nudges is written down with it, with the change being read and the ones waiting behind that; and nothing asked of it, a colour still looked for among them, reaches the film opened in its place', t => {
    const { changeKey, moveKey } = m.film_timeline
    const film = filmOf({}, { cameraZoom: [[0, 1], [10, 3]] })
    const hand = handOn(film)
    const move = time => (source, plan) => ({ next: moveKey(source, 'cameraZoom', 1, time, plan) })
    const value = to => source => ({ next: changeKey(source, 'cameraZoom', 1, { value: to }) })
    t.is('with nothing asked, as it stands', text(hand.left().source), text(film))
    for (const time of [11, 12, 12.5]) hand.edits.gather('nudge', () => hand.edits.edit('the nudges', move(time)))
    t.is('left at once, the page gone before a read ends', text(hand.left().source.tracks.cameraZoom), text([[0, 1], [12.5, 3]]))
    hand.edits.edit('the value', value(4))
    t.is('with another change behind it', text(hand.left().source.tracks.cameraZoom), text([[0, 1], [12.5, 4]]))
    hand.read(); hand.read()
    t.is('and what the reads then make is the same', text(hand.source.tracks.cameraZoom), text([[0, 1], [12.5, 4]]))

    // Another film asked for in the middle of a run
    const other = filmOf({}, { cameraZoom: [[0, 2], [10, 5]] })
    let written = null
    hand.edits.gather('nudge', () => hand.edits.edit('the nudges', move(15)))
    hand.edits.turn(done => {
      written = text(hand.source.tracks.cameraZoom)
      hand.edits.leave()
      hand.source = other
      done()
    })
    let told = 'not told'
    hand.edits.edit('asked while the other was on its way', value(7), taken => { told = taken })
    hand.edits.gather('colour', () => hand.edits.edit('the colour', value(8)))
    hand.read()
    hand.pause()
    while (hand.reads.length > 0) hand.read()
    t.is('the film that went has the run', written, text([[0, 1], [15, 4]]))
    t.is('the one in its place is as it came', text(hand.source), text(other))
    t.is('and the change that came to nothing is told so', told, null)
  })

  law('What the hand turned and set is kept on the film as it stands when its turn comes, a nudge made just before it included; the settings kept are the film\'s from then on, one moved further meanwhile is still the hand\'s, and the step back gives all of it again', t => {
    const { moveKey } = m.film_timeline
    const hand = handOn(filmOf({ blackHoleSpin: 0.2 }, { cameraZoom: [[0, 1], [10, 3]] }))
    hand.set({ blackHoleSpin: 0.6, ringEnabled: false })
    const keepHand = (source, plan) => {
      const settings = hand.overrides
      return { next: keepAt(source, { ...settings, cameraZoom: 2.5 }, 5, plan).next, label: 'the keep of three', written: { settings, look: { yaw: 0, pitch: 0, zoom: 2 } } }
    }
    hand.edits.gather('nudge', () => hand.edits.edit('the nudge', (source, plan) => ({ next: moveKey(source, 'cameraZoom', 1, 12, plan) })))
    hand.edits.edit('the keep', keepHand)
    hand.read()
    hand.set({ ringEnabled: true })
    hand.read()
    t.is('the lane nudged and kept', text(hand.source.tracks.cameraZoom), text([[0, 1], [5, 2.5], [12, 3]]))
    t.is('the setting kept', valueAt(hand.source, 'blackHoleSpin', 5), 0.6)
    t.is('what is the hand\'s still', text(hand.overrides), text({ ringEnabled: true }))
    t.is('taken back', hand.back('back'), 'back the keep of three')
    t.is('and with it', text(hand.overrides), text({ blackHoleSpin: 0.6, ringEnabled: true }))
    // A setting brought back to where the film has it is given back by Keep, though no key is written
    const same = handOn(filmOf({ blackHoleSpin: 0.2 }))
    same.set({ blackHoleSpin: 0.2 })
    same.edits.edit('the keep', source => ({ next: source, written: { settings: same.overrides, look: { yaw: 0, pitch: 0, zoom: 1 } } }))
    same.read()
    t.is('one set to the film\'s own value', text(same.overrides), text({}))
  })

  law('A setting moved while a change is being read is a step of its own under it: the change taken back leaves the setting, and the next step back gives the setting', t => {
    const { moveKey } = m.film_timeline
    const film = filmOf({}, { cameraZoom: [[0, 1], [10, 3]] })
    const hand = handOn(film)
    hand.edits.edit('the move', (source, plan) => ({ next: moveKey(source, 'cameraZoom', 1, 12, plan) }))
    hand.set({ blackHoleSpin: 0.6 })
    hand.read()
    t.is('taken back first', hand.back('back'), 'back the move')
    t.is('the film', text(hand.source), text(film))
    t.is('the setting stays', text(hand.overrides), text({ blackHoleSpin: 0.6 }))
    t.is('then', hand.back('back'), 'back the setting')
    t.is('and it is the film\'s again', text(hand.overrides), text({}))
  })

  law('A setting moved while a step back or on is being read stands on the film that step gives, as a step of its own over it: the next step back takes the setting alone, the change taken back stays so, and two settings moved meanwhile are two steps', t => {
    const { moveKey } = m.film_timeline
    const film = filmOf({}, { cameraZoom: [[0, 1], [10, 3]] })
    const at = hand => hand.source.tracks.cameraZoom[1][0]
    const changed = () => {
      const hand = handOn(film)
      hand.set({ ringEnabled: false })
      hand.edits.edit('the move', (source, plan) => ({ next: moveKey(source, 'cameraZoom', 1, 12, plan) }))
      hand.read()
      return hand
    }
    const hand = changed()
    const read = hand.backSlowly()
    hand.set({ blackHoleSpin: 0.6 })
    hand.set({ sheetBrightness: 0.4 })
    read()
    t.is('the change is taken back', at(hand), 10)
    t.is('the settings moved meanwhile stand, with the one from before', text(hand.overrides), text({ ringEnabled: false, blackHoleSpin: 0.6, sheetBrightness: 0.4 }))
    hand.back('back')
    t.is('taken back, the last of them alone', `${at(hand)} ${text(hand.overrides)}`, `10 ${text({ ringEnabled: false, blackHoleSpin: 0.6 })}`)
    hand.back('back')
    t.is('then the other', `${at(hand)} ${text(hand.overrides)}`, `10 ${text({ ringEnabled: false })}`)
    hand.back('back')
    t.is('then the one from before', text(hand.overrides), text({}))
    t.is('and there is no more', hand.back('back'), null)

    const other = changed()
    other.back('back')
    const again = other.onSlowly()
    other.set({ ringEnabled: true })
    again()
    t.is('put again, with a setting moved meanwhile', `${at(other)} ${text(other.overrides)}`, `12 ${text({ ringEnabled: true })}`)
    other.back('back')
    t.is('taken back, the setting is as it was', `${at(other)} ${text(other.overrides)}`, `12 ${text({ ringEnabled: false })}`)
    other.back('back')
    t.is('then the change', at(other), 10)
  })

  law('A turn of the camera that a seek let go comes back by one step back while nothing was done since, and goes again by a step on; the film\'s own steps, those taken back too, stand as they did, and a change made after it leaves no turn among them', t => {
    const { stepBack, stepMade, stepOn, turnLost } = m.film_steps
    const film = { source: { film: 1 }, overrides: {} }
    const turn = { yaw: 30, pitch: 0, zoom: 1, time: 4 }
    const lost = (yaw = 30) => ({ ...film, label: 'the turn', turn: { ...turn, yaw } })
    const change = label => ({ ...film, label })
    const told = ({ history, ahead }) => `${history.map(step => step.label + (step.turn ? ` ${step.turn.yaw}` : '')).join(', ')} | ${ahead.map(step => step.label + (step.turn ? ` ${step.turn.yaw}` : '')).join(', ')}`
    const begun = { history: [change('a')], ahead: [change('b')] }
    const once = turnLost(begun, lost())
    t.is('let go', told(once), 'a, the turn 30 | b')
    const back = stepBack(once, film)
    t.is('the turn that comes back', text(back.to.turn), text(turn))
    t.is('what is put again next', told(back.steps), 'a | b, the turn 30')
    t.is('let go again by a step on', told(stepOn(back.steps, film).steps), 'a, the turn 30 | b')
    t.is('another let go stands in its place', told(turnLost(once, lost(50))), 'a, the turn 50 | b')
    t.is('and in the place of one that came back', told(turnLost(back.steps, lost(50))), 'a, the turn 50 | b')
    t.is('a change made since', told(stepMade(once, change('c'))), 'a, c | ')
  })

  law('The key picked stays picked while it stands, whatever is taken back round it: by its place where the lane has as many keys, else by its second, and none where it is gone', t => {
    const { placeAmong } = m.film_steps
    t.is('moved', placeAmong([0, 5, 9], [0, 6, 9], 1), 1)
    t.is('a key before it gone', placeAmong([0, 5, 9], [5, 9], 1), 0)
    t.is('a key before it back', placeAmong([5, 9], [0, 5, 9], 1), 2)
    t.is('gone itself', placeAmong([0, 5, 9], [0, 9], 1), null)
    t.is('its lane gone', placeAmong([0], undefined, 0), null)
  })

  law('Recent holds every film changed here while they fit its room together, twelve of the longest at least, with six only opened beside them: past that a film only opened goes first, the oldest changed one after them, and what is nowhere else is named as it goes; two tabs\' lists are one by name', t => {
    const { recentMerged, recentOf, recentWith } = m.film_recent
    // "a*" is film a changed here, "a" one only opened, "a~" one pasted, "a:2*" the same film as its second change left it
    const list = names => names.split(' ').filter(Boolean).map((name) => {
      const [, film, version] = /^(\w+)(?::(\d))?[*~]?$/.exec(name)
      return { name: film, text: `${film}${version ?? ''}`, ...(name.endsWith('*') ? { changed: true } : {}), ...(name.endsWith('~') ? { from: { origin: 'paste', name: '' } } : {}) }
    })
    const told = films => films.map(film => film.name + (film.text === film.name ? '' : `:${film.text.slice(film.name.length)}`) + (film.changed ? '*' : '')).join(' ')
    const added = (names, film) => { const { recent, left, refused } = recentWith(list(names), list(film)[0]); return `${told(recent)} | ${left.join('+')} | ${refused}` }
    t.is('opened, with room', added('a b*', 'c'), 'c a b* |  | false')
    t.is('one there by that name', added('a b* c', 'b:2*'), 'b:2* a c |  | false')
    t.is('the seventh only opened, the oldest of them goes', added('a b c* d e f* g h', 'i'), 'i a b c* d e f* g |  | false')
    t.is('and is named where it was pasted, since it is nowhere else', added('a b c d e f~', 'g'), 'g a b c d e | f | false')
    t.is('changed ones do not count among the six', added('a* b* c* d* e* f* g* h*', 'i*'), 'i* a* b* c* d* e* f* g* h* |  | false')

    // A film as long as is kept, with a picture of its frame
    const long = (name, changed = true) => ({ name, text: 'x'.repeat(200_000), still: 's'.repeat(8000), length: 20, changed })
    const twelve = 'a b c d e f g h i j k l'.split(' ').map(name => long(name))
    const of = ({ recent, left, refused }) => `${recent.map(film => film.name).join(' ')} | ${left.join('+')} | ${refused}`
    t.is('the twelfth of the longest', of(recentWith(twelve.slice(1), twelve[0])), 'a b c d e f g h i j k l |  | false')
    t.is('the thirteenth, the oldest goes and is named', of(recentWith(twelve, long('m'))), 'm a b c d e f g h i j k | l | false')
    t.is('one as long, only opened, costs no changed one', of(recentWith(twelve, long('m', false))), 'a b c d e f g h i j k l |  | true')
    const small = Array.from({ length: 200 }, (_, index) => ({ name: `s${index}`, text: 'x'.repeat(5000), changed: true }))
    t.is('short ones, two hundred', recentWith(small.slice(1), small[0]).recent.length, 200)
    t.is('a film kept again without its picture keeps the one it had', recentWith([{ name: 'a', text: '1', still: 's', length: 3, changed: true }], { name: 'a', text: '2', changed: true }).recent.map(({ text, still, length }) => `${text} ${still} ${length}`).join(), '2 s 3')

    // The other tab kept a changed film since this one read the list; this one holds the list of before
    const merged = (stored, own) => told(recentMerged(list(stored), list(own)))
    t.is('a tab with nothing of its own to add writes the list as it stands', merged('new* a b*', ''), 'new* a b*')
    t.is('what the storage refused it is in it', merged('new* a b*', 'mine* a'), 'mine* a new* b*')
    t.is('a film by one name is one, as this tab has it', merged('a:2* b', 'a:3*'), 'a:3* b')
    t.is('past six only opened the oldest of them go', merged('new* a b* c d e', 'x* f g h'), 'x* f g h new* a b* c d')
    t.is('a list that is none reads as empty', told(recentOf('{}')) + told(recentOf([{ name: 'a' }, null, 3])), '')
    t.is('seven only opened read as six', recentOf(list('a b c d e f g')).length, 6)
    t.is('what a film of the list says of itself wrongly is left out', JSON.stringify(recentOf([{ name: 'a', text: 'b', still: 'https://x.y/z.png', length: 'long', from: 7 }])), '[{"name":"a","text":"b"}]')
  })

  law('A film that comes under the name of one that is nowhere else, pasted, made or changed here, takes the first number free, so both stand; the same film come again is the one that stands there, one only opened gives its place to its file\'s newer text, and a still stays with its own film', t => {
    const { nameAsItComes, recentWith } = m.film_recent
    const pasted = (name, text, more = {}) => ({ name, text, from: { origin: 'paste', name: 'pasted.json' }, ...more })
    const one = [pasted('pasted.json', 'a', { still: 's', length: 3 })]
    const second = nameAsItComes(one, { name: 'pasted.json', text: 'b' })
    t.is('the second pasted', second, 'pasted 2.json')
    const both = recentWith(one, pasted(second, 'b', { length: 9 }))
    t.is('both stand, each with its own', both.recent.map(({ name, text, still, length }) => `${name} ${text} ${still ?? 'no still'} ${length}`).join(', '), 'pasted 2.json b no still 9, pasted.json a s 3')
    t.is('the first pasted again', nameAsItComes(both.recent, { name: 'pasted.json', text: 'a' }), 'pasted.json')
    t.is('the second pasted again', nameAsItComes(both.recent, { name: 'pasted.json', text: 'b' }), 'pasted 2.json')
    t.is('a script pasted beside them', nameAsItComes(both.recent, { name: 'pasted.js', text: 'c' }), 'pasted 3.js')
    t.is('beside one changed here', nameAsItComes([{ name: 'kerr.json', text: 'a', changed: true }], { name: 'kerr.json', text: 'b' }), 'kerr 2.json')
    const opened = [{ name: 'kerr.json', text: 'a', still: 's', from: { origin: 'file', name: 'kerr.json' } }]
    t.is('beside one only opened', nameAsItComes(opened, { name: 'kerr.json', text: 'b' }), 'kerr.json')
    const stillOf = text => recentWith(opened, { name: 'kerr.json', text }).recent[0].still ?? 'none'
    t.is('its still, opened again', stillOf('a'), 's')
    t.is('and of another text by that name', stillOf('b'), 'none')
  })

  law('A still goes to a film of Recent only where it costs no film its place: with the room full the film stands without it, or with the one it had, and the list read again is as long; a longer name takes no room', t => {
    const { recentOf, recentPictured } = m.film_recent
    const films = (count, more = {}) => Array.from({ length: count }, (_, index) => ({ name: `${index} ${'long '.repeat(9)}`, text: 'x'.repeat(200_000), changed: true, ...more }))
    const still = `data:image/webp;base64,${'A'.repeat(6000)}`
    const older = `data:image/webp;base64,${'B'.repeat(8)}`
    t.is('thirteen of the longest fill the room, whatever they are called', recentOf(films(13)).length, 13)
    const full = recentPictured(films(13), films(13)[4].name, still)
    t.is('with a still taken', `${full.length} ${recentOf(full).length} ${full[4].still ?? 'none'}`, '13 13 none')
    const roomy = recentPictured(films(12), films(12)[4].name, still)
    t.is('twelve have the room for it', `${recentOf(roomy).length} ${roomy.map(film => film.still === still ? 1 : 0).join('')}`, '12 000010000000')
    const near = [...films(12), { name: 'last', text: 'x'.repeat(199_900), changed: true, still: older }]
    t.is('one that had another keeps it', recentPictured(near, 'last', still)[12].still, older)
  })

  law('What Recent holds of a film in hand is the film as it stands, the settings moved over it written in: given a sound it keeps them, a film whose text is as it came keeps that text, and one that is as it came and stands elsewhere leaves nothing there', t => {
    const { keptText } = m.film_written
    const source = filmOf({ cameraZoom: 2 }, { spinTilt: [[0, 0], [8, 20]] })
    // As the page holds a film opened from a script: what it reads as, the text it came as, and what it was then
    const hand = { kind: 'film', source, text: 'film({ duration: 20 })', opened: text(source), own: false }
    const moved = { source, overrides: { cameraZoom: 5 } }
    const zoomIn = kept => JSON.parse(kept).settings.cameraZoom
    const first = keptText(hand, moved)
    t.is('with a setting moved', zoomIn(first), 5)
    const entry = kept => ({ name: 'script edited.json', text: kept, changed: true })
    const recent = m.film_recent.recentWith([], entry(first)).recent
    // A sound is no part of the text: the film is read as it was, its settings still the hand's
    const sounded = m.film_recent.recentWith(recent, entry(keptText({ ...hand, audio: 'blob:a' }, moved))).recent
    t.is('then given a sound', sounded.map(film => `${film.name} ${zoomIn(film.text)} ${film.changed}`).join(), 'script edited.json 5 true')
    const next = filmOf({ cameraZoom: 3 })
    t.is('with a key of it changed', zoomIn(keptText(hand, { source: next, overrides: {} })), 3)
    t.is('as it came', keptText(hand, { source, overrides: {} }), null)
    t.is('brought back to that', keptText({ ...hand, source: next, text: text(next) }, { source: JSON.parse(text(source)), overrides: {} }), null)
    t.is('as it came, and nowhere else', keptText({ ...hand, own: true }, { source, overrides: {} }), hand.text)
  })

  law('A film given another name has it as a step of its history: a step back gives the name it had and leaves the film and the change made before it, the next takes that change, and the steps on give both again', t => {
    const { namesOver, stepBack, stepMade, stepOn } = m.film_steps
    const [was, now] = [{ source: { film: 1 }, overrides: {} }, { source: { film: 2 }, overrides: {} }]
    const changed = stepMade({ history: [], ahead: [] }, { ...was, label: 'the change' })
    const named = stepMade(changed, { ...now, label: 'the rename', renamed: { from: 'scene.json', to: 'Kerr.json' } })
    const names = (step, way) => { const over = namesOver(step, way); return over ? `${over.from} to ${over.to}` : 'none' }
    const back = stepBack(named, now)
    t.is('taken back', `${back.to.label}: ${names(back.to, 'takeBack')}, film ${back.to.source.film}`, 'the rename: Kerr.json to scene.json, film 2')
    const further = stepBack(back.steps, now)
    t.is('the next', `${further.to.label}: ${names(further.to, 'takeBack')}, film ${further.to.source.film}`, 'the change: none, film 1')
    const on = stepOn(further.steps, was)
    t.is('put again', `${on.to.label}: ${names(on.to, 'putAgain')}, film ${on.to.source.film}`, 'the change: none, film 2')
    const again = stepOn(on.steps, now)
    t.is('and the name', `${again.to.label}: ${names(again.to, 'putAgain')}, film ${again.to.source.film}`, 'the rename: scene.json to Kerr.json, film 2')
    t.is('taken back once more', names(stepBack(again.steps, now).to, 'takeBack'), 'Kerr.json to scene.json')
  })

  law('A changed film is called after the title of the film it was changed from, in a name a file can have, whatever that title is: once "edited" however many times it is changed, with room left for a number', t => {
    const { editedName, filmNameProblem } = m.film_recent
    t.is('by the title', editedName('White hole'), 'White hole edited')
    t.is('of one changed already', editedName('White hole edited 2'), 'White hole edited')
    t.is('of one named before by its folder', editedName('white_hole-edited'), 'white_hole edited')
    t.is('a title no file can have', editedName('Day/night: what is left?'), 'Day night what is left edited')
    const long = editedName('О чём стучат мёртвые звёзды '.repeat(4))
    t.is('a long one', `${filmNameProblem(long, [])}${long.endsWith(' edited')}`, 'true')
    t.is('and the second of it', m.preset_names.freeName([long], long, 60), `${long} 2`)
  })

  law('A film made here is called as its user types it: its name is its file\'s, in any alphabet and as its capitals stand; one that no file can have, that is too long or that another film of Recent has is refused with the reason, and a new film takes the first number free', t => {
    const { cleanFilmName, filmNameOf, filmNameProblem } = m.film_recent
    t.is('the name of a file', filmNameOf('C:\\films\\Моя Дыра.JSON'), 'Моя Дыра')
    t.is('of a path of the library', filmNameOf('fourth_dimension/clips/01_down.js'), '01_down')
    t.is('of one with a dot in it', filmNameOf('take 1.2.json'), 'take 1.2')
    t.is('typed with a kind and spaces round it', cleanFilmName('  Моя   Дыра.json '), 'Моя Дыра')
    t.is('one that may be', filmNameProblem('Моя Дыра', ['scene', 'scene 2']), '')
    t.is('none', filmNameProblem(' .json', []), 'Type a name first')
    t.is('one no file can have', filmNameProblem('day/night', []), 'A film\'s name cannot hold /')
    t.is('one too long', filmNameProblem('я'.repeat(61), []), '60 letters at most: this has 61')
    t.is('one taken, in other letters', filmNameProblem('SCENE 2', ['scene', 'scene 2']), 'Another film in Recent has this name: type another')
    const alike = `${'long film of a hole '.repeat(2)}one`
    t.is('two long names alike in their first forty letters are two', filmNameProblem(alike, [`${alike.slice(0, 40)}two`]), '')
    t.is('the first number free', m.preset_names.freeName(['scene', 'Scene 2'], 'scene', 60), 'scene 3')
    t.is('a long name keeps its letters', m.preset_names.freeName([alike], alike, 60), `${alike} 2`)
  })

  law('The seconds along the timeline\'s ruler never touch: in the lanes of a window 390, 1280 and 1600 px wide, for a film of a second and one of an hour, each is written before the next begins, and there are at least two; none runs past the lanes\' end, where one stands before its mark or, with no room there, is left out', t => {
    const { rulerMarks, rulerMost, rulerSides } = m.film_timeline
    // The lanes' width in each window: less the films card (304, none under 768), the names (272, 208 under 1280) and the edges (24);
    // and a digit of JetBrains Mono there, six tenths of the type's size (14 px under 768, 12 over it)
    for (const [window, lanes, digit] of [[390, 158, 8.4], [1280, 680, 7.2], [1600, 1000, 7.2]]) {
      let closest = Infinity
      let fewest = Infinity
      let farthest = 0
      const read = (duration, zoom, from, to) => {
        const marks = rulerMarks(duration, rulerMost(lanes, duration, duration / zoom), from, to)
        const sides = rulerSides(marks, duration, lanes * zoom)
        // m:ss, and a tenth where the marks stand closer than a second, a hairline and 4 px from its mark
        const written = marks.flatMap((mark, i) => {
          const wide = (`${Math.floor(mark / 60)}`.length + 3 + (marks[1] - marks[0] < 1 ? 2 : 0)) * digit + 5
          const at = mark / duration * lanes * zoom
          return sides[i] === null ? [] : [sides[i] === 'after' ? [at, at + wide] : [at - wide, at]]
        })
        for (let i = 1; i < written.length; i++) closest = Math.min(closest, written[i][0] - written[i - 1][1])
        return written
      }
      for (const duration of [1, 3, 7.5, 10, 20, 33, 60, 145, 600, 1800, 3600]) {
        const written = read(duration, 1)
        fewest = Math.min(fewest, written.length)
        farthest = Math.max(farthest, written[written.length - 1][1])
      }
      // Zoomed in, the stretch in sight is marked as densely, and no more of the film is than was asked for
      for (const zoom of [2, 7, 30, 100]) {
        const [from, to] = [90, 90 + 228 / zoom]
        const written = read(228, zoom, from, to)
        fewest = Math.min(fewest, written.length)
        t.below(`marks of a stretch ${(to - from).toFixed(1)} s long`, written.length, 14)
        t.near('the first one after its start, a part of it', (written[0][0] / (lanes * zoom) * 228 - from) / (to - from), 0.15, 0.151)
      }
      t.above(`${window} px: the closest two come, px between them`, closest, 2)
      // The lanes keep 12 px clear of the dock's edge
      t.below('the farthest one runs', farthest, lanes + 12)
      t.above('the fewest marks', fewest, 1)
    }
  })

  law('The timeline zooms about the playhead, which keeps its place on the screen at every step in and back out while the film goes on past both edges; it never scrolls past the film\'s ends, the whole film is where it began, and at the closest two keyframes a frame apart stand clear of each other, in a film of a second, of 3:48 and of an hour at 240 frames a second', t => {
    const { closestZoom, playheadScroll, zoomScroll } = m.film_timeline
    // A key's mark is a square of 12 px on its corner
    const mark = 12 * Math.SQRT2
    const width = 1000
    const place = (view, share) => share * view.width * view.zoom - view.scroll
    for (const [duration, fps] of [[1, 60], [228, 60], [3600, 240]]) {
      const closest = closestZoom({ duration, fps }, width)
      t.above(`${duration} s at ${fps} a second: two keyframes a frame apart, at the closest, px`, width * closest / (duration * fps), mark)
      t.is('never less than the whole film', closestZoom({ duration, fps }, 1e9), 1)
    }
    const share = 0.4
    let view = { width, zoom: 1, scroll: 0 }
    let farthest = 0
    const stood = place(view, share)
    const zooms = [1.5, 2, 5, 40, 239.7, 60, 3, 1.2, 1]
    for (const zoom of zooms) {
      view = { width, zoom, scroll: zoomScroll(view, zoom, share) }
      farthest = Math.max(farthest, Math.abs(place(view, share) - stood))
    }
    t.near('the farthest the playhead goes on the screen, px', farthest, 0, 1e-6)
    t.is('the whole film again', view.scroll, 0)
    t.is('at the film\'s last second, the end stays at the edge', zoomScroll({ width, zoom: 1, scroll: 0 }, 4, 1), 3 * width)
    t.is('at its first', zoomScroll({ width, zoom: 1, scroll: 0 }, 4, 0), 0)
    // The playhead scrolled out of sight comes to the middle
    t.near('one out of sight', place({ width, zoom: 20, scroll: zoomScroll({ width, zoom: 10, scroll: 9 * width }, 20, 0.3) }, 0.3), width / 2, 1e-6)

    const shown = { width, zoom: 10, scroll: 2000 }
    const at = px => (shown.scroll + px) / (width * shown.zoom)
    t.is('playing in sight, nothing scrolls', playheadScroll(shown, at(width / 2), true), null)
    const next = playheadScroll(shown, at(width + 1), true)
    t.near('past the edge the next stretch comes, the playhead a tenth into it', place({ ...shown, scroll: next }, at(width + 1)), width / 10, 1)
    t.is('standing at the very edge, nothing scrolls', playheadScroll(shown, at(width - 1), false), null)
    t.near('gone to a second out of sight while it stands, in the middle', place({ ...shown, scroll: playheadScroll(shown, at(-900), false) }, at(-900)), width / 2, 1)
    t.is('the whole film in sight never scrolls', playheadScroll({ width, zoom: 1, scroll: 0 }, 1, true), null)
  })

  law('A setting that another holds back says which in the list of lanes, as the film stands: held back while that one is off at every second of the film, and not once the film starts with it on, turns it on at some second, or the hand has it on', t => {
    const { readTimeline, waitsIn } = m.film_timeline
    const waits = (film, id, hand = {}) => waitsIn(readTimeline(film, planFilm(film)), hand)(id)
    t.is('Float Pace with Hand Float off', waits(filmOf({ cameraFloat: 0 }), 'cameraFloatRate'), 'cameraFloat')
    t.is('on from the start', waits(filmOf({ cameraFloat: 0.5 }), 'cameraFloatRate'), null)
    t.is('on between two seconds alone', waits(filmOf({}, { cameraFloat: [[5, 0], [6, 1], [7, 0]] }), 'cameraFloatRate'), null)
    t.is('a lane of it that never leaves 0', waits(filmOf({}, { cameraFloat: [[5, 0], [7, 0]] }), 'cameraFloatRate'), 'cameraFloat')
    t.is('put on by the hand', waits(filmOf({ cameraFloat: 0 }), 'cameraFloatRate', { cameraFloat: 1 }), null)
    t.is('put off by the hand', waits(filmOf({ cameraFloat: 1 }), 'cameraFloatRate', { cameraFloat: 0 }), 'cameraFloat')
    t.is('one that needs nothing', waits(filmOf(), 'cameraZoom'), null)
  })

  // The names of every slider of the page, as its rows say them whole
  const names = Object.values(m.simulation_specs.SIMULATION_SETTING_SPECS).map(spec => spec.spokenName ?? spec.label)
  const found = query => m.word_match.rankByWords(query, names.map(name => ({ item: name, names: [name] })))

  law('A setting is found by its name as a hand types it: whole, by one of its words, or with one slip in a word of five letters, and a name typed whole comes first', t => {
    t.is('first for "camera zoom"', found('camera zoom')[0], 'Camera Zoom')
    t.is('and for it in capitals with spaces round it', found('  Camera   ZOOM ')[0], 'Camera Zoom')
    t.is('among those for "zoom"', found('zoom').includes('Camera Zoom'), true)
    for (const slip of ['camra', 'cmaera', 'cameea', 'cameraa']) t.is(`first for "${slip} zoom"`, found(`${slip} zoom`)[0], 'Camera Zoom')
    t.is('for a word of four letters with a slip', found('zoam').length, 0)
    t.is('for nothing typed', found('  ').length, 0)
    // Typed whole, a name stands before the longer ones that begin with it
    const whole = names.filter(name => names.filter(other => other === name).length === 1 && found(name)[0] !== name)
    t.is('names that do not come first when typed whole', whole.join(', '), '')
  })

  law('What is typed is looked for round a name too: where the setting lives and what its hint says answer after the name itself, and a lean puts one of two alike after the other', t => {
    const rows = [
      { item: 'hint', names: ['trail fade'], far: 'how soon the glow goes' },
      { item: 'place', names: ['strength'], around: 'bloom glow' },
      { item: 'late', names: ['glow size'], lean: 0.5 },
      { item: 'name', names: ['glow size'] },
      { item: 'none', names: ['spin'] }
    ]
    t.is('for "glow"', m.word_match.rankByWords('glow', rows).join(' '), 'name late place hint')
    t.is('for two words, one the name\'s and one its place\'s', m.word_match.rankByWords('bloom strength', rows).join(' '), 'place')
  })

  law('A film of the library is found by every word typed, each by itself and in any order, in its title, its file\'s name or its line, and by a word with е in it where the title has ё', t => {
    const film = ['Пролёт над чёрной дырой', 'proliot_kerr', 'Камера идёт у самого горизонта']
    const finds = typed => m.word_match.holdsWords(typed, film)
    t.is('е typed for ё', finds('пролет'), true)
    t.is('ё typed, in capitals', finds('ПРОЛЁТ'), true)
    t.is('ё of two letters, as a Mac writes it', finds('проле\u0308т'), true)
    t.is('words apart, the last first', finds('дырой пролет'), true)
    t.is('a word of the title and one of the line', finds(' kerr   камера '), true)
    t.is('a word that is nowhere', finds('пролет спираль'), false)
    t.is('nothing typed', finds('  '), true)
  })
}
