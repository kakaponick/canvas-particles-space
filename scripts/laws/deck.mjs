// What the deck's two lists say: how a gesture and its keys are written (src/lib/key_ways.ts). What the cards do on the
// page is the page's own and is not held here.

export default function deck ({ law }, m) {
  law('Keys held together read as a chord and keys any of which does it as a choice, on a card and to a screen reader, by the names the platform has for them', t => {
    const { sayWay, wayParts } = m.key_ways
    const written = (way, mac) => wayParts(way, mac).map(({ kind, text }) => kind === 'key' ? `[${text}]` : text).join(' ')
    for (const [what, way, drawn, said] of [
      ['one key', ['Home'], '[Home]', 'Home'],
      ['a chord', ['Ctrl', 'Z'], '[Ctrl] + [Z]', 'Ctrl+Z'],
      ['a chord of three', ['Ctrl', 'Shift', 'Z'], '[Ctrl] + [Shift] + [Z]', 'Ctrl+Shift+Z'],
      ['a choice', ['1', '3', '7'], '[1] / [3] / [7]', '1, 3 or 7'],
      ['a choice of two', ['PgUp', 'PgDn'], '[PgUp] / [PgDn]', 'PgUp or PgDn'],
      ['a choice under a held key', ['Shift', '1', '3', '7'], '[Shift] + [1] / [3] / [7]', 'Shift+1, 3 or 7'],
      ['a run of keys', ['0', '…', '9'], '[0] … [9]', '0 to 9'],
      ['a gesture', ['(drag)'], 'drag', 'drag'],
      ['a gesture under a held key', ['Shift', '(drag)'], '[Shift] + drag', 'Shift+drag'],
      ['a held key alone', ['Shift'], '[Shift]', 'Shift']
    ]) {
      t.is(`${what}, drawn`, written(way, false), drawn)
      t.is(`${what}, said`, sayWay(way, false), said)
    }
    t.is('on a Mac', written(['Ctrl', 'Shift', 'Z'], true), '[Cmd] + [Shift] + [Z]')
    t.is('on a Mac, said', sayWay(['Alt', '(wheel)'], true), 'Option+wheel')
  })

  law('Undo is told as whoever is told can do it: its keys, a Mac\'s where the keyboard is one, and to a finger the button, by the place it stands at on that width and over a film', t => {
    const { undoWay } = m.key_ways
    const told = (hand, mac = false) => undoWay({ touch: true, narrow: false, over: 'scene', ...hand }, mac)
    t.is('keys', told({ touch: false }), 'Ctrl+Z')
    t.is('a Mac\'s', told({ touch: false }, true), 'Cmd+Z')
    t.is('keys over a film, in a narrow window', told({ touch: false, narrow: true, over: 'film' }), 'Ctrl+Z')
    t.is('a finger, the button in the bar', told({}), 'Undo')
    t.is('a finger on an iPad, which has no keys to name', told({}, true), 'Undo')
    t.is('a finger on a narrow screen, whose bar keeps it in its last menu', told({ narrow: true }), 'Undo in the \u2026 menu')
    t.is('a finger over a film, its timeline open', told({ narrow: true, over: 'timeline' }), 'Undo')
    t.is('a finger over a film alone, where no Undo is in sight', told({ over: 'film' }), 'Undo out of full screen')
  })

  law('A row Changed has shown stays in the part it was first listed in, put back or moved again, until the settings are measured from something else', t => {
    const { listedWith } = m.changed_rows
    const rows = listing => JSON.stringify(listing.rows)
    const first = listedWith({ from: '', rows: {} }, 'kerr', { changed: ['a'], set: ['b', 'c'] })
    t.is('as it opens', rows(first), JSON.stringify({ a: 'changed', b: 'set', c: 'set' }))
    const moved = listedWith(first, 'kerr', { changed: ['b'], set: ['c'], device: ['d'] })
    t.is('one put back, one of the preset\'s moved, one of the device\'s come', rows(moved), JSON.stringify({ a: 'changed', b: 'set', c: 'set', d: 'device' }))
    t.is('nothing new is the same list, so the card is not drawn again for it', listedWith(moved, 'kerr', { changed: ['a', 'b'] }) === moved, true)
    t.is('the list handed in is left as it was', rows(first), JSON.stringify({ a: 'changed', b: 'set', c: 'set' }))
    t.is('another preset', rows(listedWith(moved, 'pair', { changed: ['c'] })), JSON.stringify({ c: 'changed' }))
  })
}
