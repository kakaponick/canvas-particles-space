// A film's picture in numbers (src/lib/picture_numbers.ts), on patterns drawn here whose light and motion are known:
// what a preview and a render tell an agent that has not looked. Whether the card hands the frames over whole
// (film_watch.ts) is seen in a render's own lines, and is not held here.

export default function picture ({ law }, m) {
  const { CELLS_ACROSS, readFrameNumbers, motionBetween, filmNumbersTold } = m.picture_numbers
  const COLUMNS = CELLS_ACROSS
  const ROWS = COLUMNS * 9 / 16
  const STRIDE = COLUMNS + 7

  // Soft blobs on a dark ground, and a frame of them slid by `across` and `down` cells, grown `zoom` times and turned by
  // `turn` round the frame's middle, as RGBA bytes inside a wider picture
  const waveAt = (x, y) => 0.5 + 0.25 * Math.sin(x * 0.42) + 0.25 * Math.sin(y * 0.42)
  function frameOf ({ across = 0, down = 0, zoom = 1, turn = 0, bright = 180, noise = 0 } = {}) {
    const rgba = new Uint8ClampedArray(STRIDE * (ROWS + 3) * 4).fill(255)
    const middle = [(COLUMNS - 1) / 2, (ROWS - 1) / 2]
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const x = (column - middle[0] - across) / zoom
        const y = (row - middle[1] - down) / zoom
        const wave = waveAt(middle[0] + x * Math.cos(turn) + y * Math.sin(turn), middle[1] + y * Math.cos(turn) - x * Math.sin(turn))
        const at = ((row + 3) * STRIDE + column + 7) * 4
        rgba[at] = rgba[at + 1] = rgba[at + 2] = bright * wave + noise * (random() - 0.5)
      }
    }
    return rgba
  }
  const drawn = m.random.createRandom(7)
  const random = () => m.random.nextRandom(drawn)
  const read = rgba => {
    const cells = new Float32Array(COLUMNS * ROWS)
    return { numbers: readFrameNumbers(rgba, STRIDE, 7, 3, COLUMNS, ROWS, cells, new Float32Array(COLUMNS * ROWS)), cells }
  }

  law('a preview tells how light a frame is, where its light stands and how far the picture went since another', t => {
    const still = read(frameOf())
    let sum = 0
    for (let row = 0; row < ROWS; row++) for (let column = 0; column < COLUMNS; column++) sum += waveAt(column, row)
    // Its codes are whole numbers, half of one off at most
    t.near('the light of a frame of known light', still.numbers.light, sum * 180 / 255 / COLUMNS / ROWS, 0.5 / 255)
    const corner = new Uint8ClampedArray(STRIDE * (ROWS + 3) * 4)
    corner.fill(255, ((3 + 9) * STRIDE + 7 + 72) * 4, ((3 + 9) * STRIDE + 7 + 73) * 4)
    const lone = read(corner).numbers
    t.near('one lit cell: its place across', lone.middle[0], 72.5 / COLUMNS, 1e-6)
    t.near('one lit cell: its place down', lone.middle[1], 9.5 / ROWS, 1e-6)
    t.is('a frame drawn twice has one print', still.numbers.print, read(frameOf()).numbers.print)
    t.is('and another frame another', still.numbers.print === read(frameOf({ across: 0.5 })).numbers.print, false)
    // How far a place goes on the average over the frame, in cells, worked out place by place
    const meanOf = ({ across = 0, down = 0, zoom = 1, turn = 0 }) => {
      let far = 0
      for (let row = 0; row < ROWS; row++) {
        for (let column = 0; column < COLUMNS; column++) {
          const x = column - (COLUMNS - 1) / 2
          const y = row - (ROWS - 1) / 2
          far += Math.hypot(across + (zoom - 1) * x - turn * y, down + (zoom - 1) * y + turn * x)
        }
      }
      return far / COLUMNS / ROWS
    }
    for (const [name, move] of [['slid', { across: 0.6, down: -0.8 }], ['grew', { zoom: 1.02 }], ['turned', { turn: 0.015 }], ['did all three', { across: 0.3, zoom: 0.99, turn: 0.01 }]]) {
      const { pace } = motionBetween(still.cells, read(frameOf(move)).cells, COLUMNS, ROWS)
      t.within(`a picture that ${name}, in cells`, pace * COLUMNS, meanOf(move), 0.1)
    }
    // A flicker of ten codes a cell, which goes nowhere
    const flicker = motionBetween(read(frameOf({ noise: 20 })).cells, read(frameOf({ noise: 20 })).cells, COLUMNS, ROWS)
    t.below('a picture that flickers in its place, in cells', flicker.pace * COLUMNS, 0.05)
  })

  law('a render tells where its picture is black, stands still, jumps in light, rushes and stops', t => {
    const FPS = 30
    const seconds = (from, to, value) => frame => frame >= from * FPS && frame < to * FPS ? value : null
    // Ten seconds moving at one pace, with a second of black, two of stillness, a flash, a rush and a stop laid in
    const laid = [
      seconds(0, 1, { light: 0, black: 1, moved: 0, pace: 0 }), seconds(3, 5, { moved: 0, pace: 0 }),
      seconds(7, 7.5, { pace: 0.008 }), seconds(9, 10, { pace: 0.0002 }), seconds(6, 6 + 1 / FPS, { light: 0.4 })
    ]
    const numbers = { light: [], black: [], white: [], moved: [], pace: [] }
    for (let frame = 0; frame < 11 * FPS; frame++) {
      const own = Object.assign({ light: 0.1, black: 0.5, white: 0, moved: 0.01, pace: 0.002 }, ...laid.map(part => part(frame)))
      for (const key of Object.keys(numbers)) numbers[key].push(own[key])
    }
    const lines = filmNumbersTold(numbers, FPS, []).join('\n')
    t.is('the black second', /black 0-1 s/.test(lines), true)
    t.is('the still two', /stands still 3-5 s/.test(lines), true)
    t.is('the flash', /light jumps in one frame .*at 6 s/.test(lines), true)
    t.is('the rush, by the window it lies in', /rushes at (6\.5|7|7\.1)-7\.\d s/.test(lines), true)
    t.is('the stop, by the window it lies in', /stops at 9(\.\d)?-10(\.\d)? s/.test(lines), true)
    const even = { light: [], black: [], white: [], moved: [], pace: [] }
    for (let frame = 0; frame < 10 * FPS; frame++) {
      for (const [key, value] of Object.entries({ light: 0.1, black: 0.5, white: 0, moved: 0.01, pace: 0.002 * (1 + 0.5 * Math.sin(frame / 20)) })) even[key].push(value)
    }
    t.is('an even film tells none of them', /black|still|jumps|rushes|stops/.test(filmNumbersTold(even, FPS, []).join('\n')), false)
  })
}
