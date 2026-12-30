// A setup kept and passed on: the names presets take (src/lib/preset_names.ts), the file and the link a setup is read
// from and what a link was laid over (src/lib/setup_file.ts), its address (src/lib/setup_address.ts), one deck written
// by two tabs and the order of a Bench (src/lib/deck_merge.ts).
// What the browser stores and what a press does is the page's own and is not held here.

export default function setup ({ law }, m) {
  const text = value => JSON.stringify(value)

  law('A free name is the one asked for, or it with the first number no preset has, a copy of a copy counted on and not numbered twice, and never longer than a name may be', t => {
    const { freeName } = m.preset_names
    t.is('nothing has it', freeName(['Kerr'], 'Mine'), 'Mine')
    t.is('one has it, in other letters', freeName(['kerr'], 'Kerr'), 'Kerr 2')
    t.is('its copy stands too', freeName(['Kerr', 'Kerr 2'], 'Kerr'), 'Kerr 3')
    t.is('a copy of a copy', freeName(['Kerr', 'Kerr 2'], 'Kerr 2'), 'Kerr 3')
    t.is('a name as long as may be', freeName(['abcdefghijklmnopqrstuvwxyz012345'], 'abcdefghijklmnopqrstuvwxyz012345'), 'abcdefghijklmnopqrstuvwxyz0123 2')
  })

  law('A name is refused with its reason where it is empty, longer than 32 letters, a built-in preset\'s or another\'s, and a letter is one whatever it takes to store', t => {
    const { nameProblem } = m.preset_names
    const problem = name => nameProblem(name, ['Kerr'], ['Mine'])
    t.is('a new name', problem(' Yours '), '')
    t.is('no name', problem('  '), 'Type a name first')
    t.is('of a built-in preset', problem('kerr'), 'A built-in preset has this name: type another')
    t.is('of another preset', problem('mine '), 'Another preset has this name: type another')
    t.is('32 letters', problem('a'.repeat(32)), '')
    t.is('45 letters', problem('a'.repeat(45)), '32 letters at most: this has 45')
    t.is('32 letters of two units each', problem('\u{1F30C}'.repeat(32)), '')
    t.is('a name cut between its letters', m.simulation_presets.normalizePresetName('\u{1F30C}'.repeat(33)), '\u{1F30C}'.repeat(32))
  })

  law('A setup\'s file is called by its preset\'s name in any alphabet, so two files are told apart', t => {
    const { fileNameOf } = m.preset_names
    t.is('Latin', fileNameOf('Spiral Galaxy 2'), 'spiral-galaxy-2.space.json')
    t.is('Cyrillic', fileNameOf('Моя дыра: №1'), 'моя-дыра-1.space.json')
    t.is('no letter in it', fileNameOf('***'), 'setup.space.json')
  })

  law('What is not a setup is read as none: no JSON, no settings the scene has, another program\'s file, a film; a setup with nothing off its defaults is one, and so is the link that carries it', t => {
    const { readSetup } = m.setup_file
    const defaults = m.particle_store.useParticleStore.getState()
    const read = (value, link = false) => readSetup(typeof value === 'string' ? value : text(value), defaults, link)
    for (const [what, value] of [
      ['words', 'hello'], ['a list', [1]], ['an empty object', {}], ['keys the scene has not', { colour: 'red', settings: { zoom: 3 } }],
      ['another program\'s', { app: 'another', settings: { blackHoleSpin: 0.5 } }], ['a film', { duration: 20, settings: { blackHoleSpin: 0.5 }, tracks: {} }]
    ]) t.is(what, read(value), null)
    t.is('a link with keys the scene has not', read({ zoom: 3 }, true), null)
    t.is('bare settings', read({ blackHoleSpin: 0.5 }).settings.blackHoleSpin, 0.5)
    t.is('a file whose setup stands on its defaults', read({ app: 'canvas-particles-space', setup: 1, name: 'Default', settings: {} }).settings.blackHoleSpin, defaults.blackHoleSpin)
    t.is('a link of the defaults', read({}, true).settings.blackHoleSpin, defaults.blackHoleSpin)
    t.is('the preset the file names', read({ app: 'canvas-particles-space', setup: 1, name: 'Mine', settings: {} }).name, 'Mine')
  })

  // Red where a key of the camera is left out of the text or read as a change of the scene, or a loop of another text is kept
  law('A copied view brings back its scene, its camera, its loops, how the page drew it and its moment, or its camera and the camera\'s loops alone over another scene; a text of the camera alone, as older pages wrote it, opens, and loops that cannot be read leave the view', t => {
    const { cameraOfView, readView, sceneOfView, viewText } = m.view_clip
    const defaults = m.particle_store.useParticleStore.getState()
    const preset = { id: 'one', settings: { ...defaults, blackHoleSpin: 0.5, cameraZoom: 3 } }
    const loops = text([{ key: 'cameraPitch', way: 'round', seconds: 20 }, { key: 'bloom', way: 'swing', to: 2, seconds: 9 }])
    const stood = { ...preset.settings, blackHoleSpin: 0.7, cameraZoom: 18.71, cameraPitch: 94, cameraSpin: 3, loops }
    const device = { renderScale: 1.5, antialiasing: false, cameraTrails: true, settleField: true }
    const moment = { version: m.scene_moment.MOMENT_VERSION, seed: 7, hole: [0.5, 0.5, 0, 0, 0.5, 0.5], own: { time: 12.5 }, loops: { cameraPitch: 0.25 } }
    const written = viewText({ ...stood, ...device }, preset, 'Mine', { moment, paused: true })
    t.is('what stands apart from the camera', text(JSON.parse(written).scene), text({ blackHoleSpin: 0.7 }))
    const read = readView(written)
    t.is('the moment, the pause, the picture and the name', text([read.stood, read.scene.picture, read.scene.name, read.anew]), text([{ moment, paused: true }, device, 'Mine', false]))
    t.is('the interface it opens with, and none said', text([readView(viewText({ ...stood, ...device }, preset, '', null, { shown: 'bench', bench: ['bloom'] })).deck, readView(written).deck]), text([{ shown: 'bench', bench: ['bloom'] }, null]))
    const other = readView(text({ ...JSON.parse(written), moment: { ...moment, version: 0 } }))
    t.is('a moment of another version is left, the rest opens', text([other.stood, other.anew, other.view.cameraPitch]), text([null, true, 94]))
    const back = sceneOfView(read, preset.settings)
    t.is('every setting comes back', m.simulation_presets.SIMULATION_SETTING_KEYS.filter(key => text(back[key]) !== text(stood[key])).join(), '')
    const over = cameraOfView(read, text([{ key: 'cameraYaw', way: 'back', seconds: 5 }, { key: 'nebulaSize', way: 'swing', to: 50, seconds: 5 }]))
    t.is('over another scene, its own loops but the camera\'s', over.loops, text([{ key: 'nebulaSize', way: 'swing', to: 50, seconds: 5 }, { key: 'cameraPitch', way: 'round', seconds: 20 }]))
    t.is('and nothing of the scene', 'blackHoleSpin' in over, false)
    const old = readView('{"cameraZoom":18.71,"cameraPitch":94}')
    t.is('an older text', text([old.scene, old.view.cameraZoom, old.loops]), text([null, 18.71, '']))
    const broken = readView('{"cameraZoom":2,"loops":[{"key":"nope"}]}')
    t.is('loops that cannot be read', text([broken.view.cameraZoom, broken.loops, broken.broken !== '']), text([2, '', true]))
    t.is('no view', text([readView('hello'), readView('{"bloom":1}'), readView('{"cameraZoom":"2"}')]), text([null, null, null]))
  })

  law('Every preset of a file joins the saved or is named among those left out: one whose name is taken, by a saved one, a built-in one or one before it in the file, and one that cannot be read', t => {
    const { joinPresets, readSetup } = m.setup_file
    const defaults = m.particle_store.useParticleStore.getState()
    const entry = name => ({ name, settings: { blackHoleSpin: 0.2 } })
    const file = readSetup(text({ app: 'canvas-particles-space', setup: 1, name: 'x', settings: {}, presets: [entry('Mine'), entry('KERR'), entry('New'), entry('new '), { name: 'Broken' }, 7] }), defaults)
    t.is('entries that cannot be read', file.unread, 2)
    const { joined, left } = joinPresets(['Kerr', 'mine'], file.presets)
    t.is('joined', text(joined.map(preset => preset.name)), text(['New']))
    t.is('left out', text(left), text(['Mine', 'KERR', 'new']))
  })

  law('A preset that comes with the page has an address in words, its own and no other\'s, found by its name however it is written; settings that stand off it go beside its name and come back the same', t => {
    const { linkTo, naming, readAddress, withoutSetup } = m.setup_address
    const { changedSimulationSettings, pickSimulationSettings } = m.simulation_presets
    const page = 'https://space.example/'
    const plain = pickSimulationSettings(m.particle_store.useParticleStore.getState())
    const standard = { id: 'default', name: 'Default', settings: plain }
    const presets = [standard, ...m.preset_scenes.SCENE_PRESETS.map(({ id, name, sets }) => ({ id, name, settings: pickSimulationSettings({ ...plain, ...sets }) }))]
    const read = address => readAddress(`${page}${address}`, presets, standard)
    const link = (settings, preset) => linkTo(`${page}?agent&film=kerr#setup=e30`, settings, preset, standard)
    const apart = (a, b) => Object.keys(changedSimulationSettings(a, b)).join()
    // Each fault by its preset, so a list that holds is an empty one
    const faults = found => presets.filter(preset => !found(preset)).map(({ id }) => id).join()
    t.is('its link is its name alone', faults(preset => link(preset.settings, preset) === `${page}?preset=${preset.id}` && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(preset.id)), '')
    t.is('which opens it', faults(({ id, settings }) => {
      const opened = read(`?preset=${id}`)
      return opened.preset.id === id && opened.whole && apart(opened.settings, settings) === ''
    }), '')
    t.is('its name as the list writes it', faults(({ id, name }) => read(`?preset=${encodeURIComponent(name)}`).preset.id === id), '')
    t.is('in other letters', read('?preset=NILE_delta').preset.id, 'nile-delta')
    // A setting moved, and one the preset moves put back on its default
    const nile = presets.find(({ id }) => id === 'nile-delta')
    const [set] = Object.keys(changedSimulationSettings(nile.settings, plain))
    const moved = { ...nile.settings, blackHoleSpin: 0.5, [set]: plain[set] }
    const address = link(moved, nile)
    const opened = readAddress(address, presets, standard)
    t.is('changed, it is named still', address.startsWith(`${page}?preset=nile-delta#setup=`), true)
    t.is('and opens as it was', [opened.preset.id, opened.whole, apart(opened.settings, moved)].join(), 'nile-delta,false,')
    t.is('settings of no preset name none', link({ ...plain, blackHoleSpin: 0.5 }, standard), `${page}#setup=eyJibGFja0hvbGVTcGluIjowLjV9`)
    t.is('and are read off the defaults', apart(read('#setup=eyJibGFja0hvbGVTcGluIjowLjV9').settings, plain), 'blackHoleSpin')
    t.is('a name no preset has', read('?preset=nile-dleta').unknown, 'nile-dleta')
    t.is('beside settings too, which stand off nothing known', read('?preset=nile-dleta#setup=e30').unknown, 'nile-dleta')
    t.is('settings cut on their way', read('?preset=nile-delta#setup=eyJibGFj').broken, true)
    t.is('an address of neither', [read(''), read('?preset='), read('?film=kerr#top')].join(), ',,')
    t.is('the page\'s address keeps its other words', naming(`${page}?film=kerr`, 'sun'), `${page}?film=kerr&preset=sun`)
    t.is('and lets the name go', naming(`${page}?film=kerr&preset=sun`, null), `${page}?film=kerr`)
    t.is('or the settings', withoutSetup(`${page}?preset=sun#setup=e30`), `${page}?preset=sun`)
  })

  law('A link is laid over the viewer\'s own settings, which stay to go back to: through a second link where only the camera moved between them, else the settings as they were made since; nothing is kept of a page on its defaults', t => {
    const { laidOver } = m.setup_file
    const settings = sets => ({ ...m.simulation_presets.pickSimulationSettings(m.particle_store.useParticleStore.getState()), ...sets })
    const view = new Set(['cameraZoom'])
    const lay = (before, own, link) => laidOver(before, { settings: own, preset: 'mine' }, link, settings({}), view)
    const [own, first, second] = [settings({ blackHoleSpin: 0.5 }), settings({ blackHoleSpin: 0.9 }), settings({ blackHoleSpin: 0.1 })]
    t.is('on the defaults', lay(null, settings({}), first), null)
    t.is('the same settings', lay(null, own, own), null)
    const over = lay(null, own, first)
    t.is('its own', over.own.settings.blackHoleSpin, 0.5)
    t.is('and their preset', over.own.preset, 'mine')
    t.is('a second link after a look round', lay(over, settings({ blackHoleSpin: 0.9, cameraZoom: 3 }), second).own.settings.blackHoleSpin, 0.5)
    t.is('a second link after a change', lay(over, settings({ blackHoleSpin: 0.9, blackHoleSize: 20 }), second).own.settings.blackHoleSize, 20)
    t.is('a second link after everything was put on its default', lay(over, settings({}), second)?.own.settings.blackHoleSpin, 0.5)
    t.is('a second link after the way back', lay({ ...over, back: true }, settings({ blackHoleSpin: 0.9, cameraZoom: 3 }), second).own.settings.blackHoleSpin, 0.9)
  })

  law('Whether the viewer\'s own setup was written down beside a link\'s is told: not where the browser refuses it, so nothing is written over it; and nothing is lost where there is none to keep', t => {
    const { readUnder, writeUnder } = m.setup_file
    const defaults = m.simulation_presets.pickSimulationSettings(m.particle_store.useParticleStore.getState())
    const under = { own: { settings: { ...defaults, blackHoleSpin: 0.5 }, preset: 'mine' }, link: { ...defaults, blackHoleSpin: 0.9 }, back: false }
    // A browser's storage as a page has it: one that holds, one that is full, and one the browser keeps from the page
    const box = () => {
      const held = new Map()
      return { getItem: key => held.get(key) ?? null, setItem: (key, value) => { held.set(key, value) }, removeItem: key => { held.delete(key) } }
    }
    const full = { ...box(), setItem: () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError') } }
    const blocked = () => { throw new DOMException('Access is denied for this document.', 'SecurityError') }
    const holds = box()
    t.is('written', writeUnder(() => holds, under, defaults), true)
    t.is('and read again', readUnder(() => holds, defaults, 'default').own.settings.blackHoleSpin, 0.5)
    t.is('with its preset', readUnder(() => holds, defaults, 'default').own.preset, 'mine')
    t.is('a full storage', writeUnder(() => full, under, defaults), false)
    t.is('a blocked storage', writeUnder(blocked, under, defaults), false)
    t.is('nothing of the viewer\'s, storage blocked', writeUnder(blocked, null, defaults), true)
    t.is('gone back to, so it is the page\'s own again, storage blocked', writeUnder(blocked, { ...under, back: true }, defaults), true)
    t.is('gone back to', [writeUnder(() => holds, { ...under, back: true }, defaults), readUnder(() => holds, defaults, 'default')].join(), 'true,')
    t.is('a blocked storage, read', readUnder(blocked, defaults, 'default'), null)
  })

  law('Two tabs write one deck: what a tab changed is written, and what the other wrote since stays, each Bench, fold and pace of the hand on its own the cards as one and the place of the view\'s controls', t => {
    const { mergedDeck } = m.deck_merge
    const base = { open: ['camera'], places: { camera: { dock: 'left' } }, benches: { kerr: ['a'], old: ['b'] }, folded: ['x', 'y'], hand: { orbit: 1, zoom: 1 }, nav: { side: 'left', at: 1 } }
    const other = { open: ['camera', 'ring'], places: { camera: { dock: 'left' }, ring: { dock: 'right' } }, benches: { kerr: ['a', 'c'], old: ['b'], mine: ['d'] }, folded: ['y', 'z'], hand: { orbit: 2, zoom: 1 }, nav: { side: 'right', at: 0.5 } }
    t.is('nothing changed here', text(mergedDeck(base, base, other)), text(other))
    t.is('nothing written there', text(mergedDeck(base, other, base)), text(other))
    const own = { ...base, benches: { kerr: ['a'], nature: ['e'] }, folded: ['x', 'y', 'w'], hand: { orbit: 1, zoom: 3 } }
    const merged = mergedDeck(base, own, other)
    t.is('its Bench, one it took away, and the other tab\'s two', text(merged.benches), text({ kerr: ['a', 'c'], mine: ['d'], nature: ['e'] }))
    t.is('the folds of both', text(merged.folded), text(['y', 'z', 'w']))
    t.is('the hand of both', text(merged.hand), text({ orbit: 2, zoom: 3 }))
    t.is('the controls where the other tab put them', text(merged.nav), text(other.nav))
    t.is('the controls put elsewhere in both: here', text(mergedDeck(base, { ...own, nav: { side: 'left', at: 0 } }, other).nav), text({ side: 'left', at: 0 }))
    t.is('the cards of the tab that moved them', text([merged.open, merged.places]), text([other.open, other.places]))
    t.is('one Bench changed in both is the one written last, touched last', text(mergedDeck(base, { ...base, benches: { ...base.benches, kerr: ['f'] } }, other).benches), text({ old: ['b'], mine: ['d'], kerr: ['f'] }))
  })

  law('A Bench stands by categories, each once and in the order they came: a setting joins its own, one carried past them takes its category along, and a step moves it among its rows and then the category among the others', t => {
    const { grouped, placed, stepped } = m.deck_merge
    const of = key => key[0]
    const bench = ['a1', 'a2', 'b1', 'b2', 'c1']
    t.is('mixed, by categories', grouped(['b1', 'a1', 'b2', 'c1', 'a2'], of).join(), 'b1,b2,a1,a2,c1')
    t.is('added', placed(bench, 'a3', undefined, of).join(), 'a1,a2,a3,b1,b2,c1')
    t.is('added of a new category', placed(bench, 'd1', undefined, of).join(), 'a1,a2,b1,b2,c1,d1')
    t.is('added again', placed(bench, 'a1', undefined, of).join(), bench.join())
    t.is('carried down among its own', placed(bench, 'a1', 2, of).join(), 'a2,a1,b1,b2,c1')
    t.is('carried up among its own', placed(bench, 'b2', 2, of).join(), 'a1,a2,b2,b1,c1')
    t.is('carried over the first category', placed(bench, 'b2', 0, of).join(), 'b2,b1,a1,a2,c1')
    t.is('put between two others', placed(bench, 'd1', 2, of).join(), 'a1,a2,d1,b1,b2,c1')
    t.is('put amid another\'s rows', placed(bench, 'd1', 3, of).join(), 'a1,a2,b1,b2,d1,c1')
    t.is('a step among its own', stepped(bench, 'a1', 1, of).join(), 'a2,a1,b1,b2,c1')
    t.is('a step past the next category', stepped(bench, 'a2', 1, of).join(), 'b1,b2,a1,a2,c1')
    t.is('a step before the last category', stepped(bench, 'b1', -1, of).join(), 'b1,b2,a1,a2,c1')
    t.is('no step past an end', [stepped(bench, 'a1', -1, of).join(), stepped(bench, 'c1', 1, of).join()].join(' '), `${bench.join()} ${bench.join()}`)
  })
}
