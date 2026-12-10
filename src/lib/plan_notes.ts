// What a plan tells an agent about the film it was given (a film, a reel, a script, a fractal zoom): each
// note says what kind of thing it is (its code, which an agent can act on without reading the sentence), the
// setting or the part of the film it is about (a key, or a path such as 'captions[2]'; null for the film as
// a whole) and the sentence an agent reads. What is shown as text (the space server's "Adjusted:" line, the
// film mode's list) is the messages
export type NoteCode =
  // A number moved into its range or onto its slider's step
  | 'range' | 'step'
  // A setting that changes nothing in the film: its gate or its mode is shut throughout (setting_gates.ts)
  | 'inert'
  // A setting whose own track holds another value from the film's first frame
  | 'never-shown'
  // A pan with no zoom, which leaves the frame where it was
  | 'pan'
  // The frame's size and scale
  | 'frame'
  // Letters a face lacks
  | 'face'
  // A track that leaps, or a repeating track whose round leaps
  | 'jump' | 'round'
  // What a calm film does not do
  | 'calm'
  // The seam of a loop
  | 'loop'
  // Narration and its subtitles
  | 'speech' | 'subtitles'
  // Words on the frame that ask more time to read than they are shown for
  | 'reading'
  // A shape drawn over the frame, a caption, the platforms' interface, the second hole a part rides with
  | 'graphic' | 'caption' | 'platform' | 'companion'
  // The title's words, drawn when they are set
  | 'title'
  // A film's "powers" section, which gives way to the film's own values
  | 'powers'
  // A part of a film left out or given way, a script's value held on its way, a reel's clips and seams
  | 'ignored' | 'script' | 'reel'
  // The Mandelbrot zoom's target and depth
  | 'fractal'

export interface PlanNote {
  code: NoteCode
  key: string | null
  message: string
}

export const note = (code: NoteCode, key: string | null, message: string): PlanNote => ({ code, key, message })

// The sentences, for a line of text
export const noteMessages = (notes: readonly PlanNote[]) => notes.map(told => told.message)

// A note of a part (a reel's clip) told in the whole: its sentence opens on where the part stands
export const noteIn = (where: string, told: PlanNote): PlanNote => ({ ...told, message: `${where}: ${told.message}` })
