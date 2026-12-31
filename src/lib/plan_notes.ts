// What a plan tells an agent about its film, reel or script. A note has:
// - a code, its kind, which an agent acts on without reading the sentence
// - what it is about: a setting's key or a path such as 'captions[2]', null for the film as a whole
// - the sentence an agent reads; what is shown as text (the space server's "Adjusted:" line, the film mode's list) is
//   these messages
export type NoteCode =
  // A number moved into its range or onto its slider's step
  | 'range' | 'step'
  // A setting that changes nothing in the film: its gate or its mode is shut throughout (setting_gates.ts)
  | 'inert'
  // A setting whose own track holds another value from the film's first frame
  | 'never-shown'
  // A pan with no zoom, which leaves the frame where it was
  | 'pan'
  // A place on the space sheet, or in the space round the hole, in a film that lays no sheet
  | 'sheet'
  // The frame's size and scale
  | 'frame'
  // Letters a face lacks
  | 'face'
  // A track that leaps, or a repeating track whose round leaps
  | 'jump' | 'round'
  // A camera going down into the hole whose picture stops or rushes on the way
  | 'descent'
  // What a calm film does not do
  | 'calm'
  // The seam of a loop
  | 'loop'
  // Narration and its subtitles
  | 'speech' | 'subtitles'
  // Words on the frame that ask more time to read than they are shown for
  | 'reading'
  // Words written as an advert's, not an explanation's: a word of wonder, a line about the film itself, stacked questions
  | 'wording'
  // A shape drawn over the frame, a caption, the platforms' interface, the second hole a part rides with
  | 'graphic' | 'caption' | 'platform' | 'companion'
  // The title's words, drawn when they are set
  | 'title'
  // A film's "powers" section, which gives way to the film's own values
  | 'powers'
  // A part of a film left out or given way, a script's value held on its way, a reel's clips and seams
  | 'ignored' | 'script' | 'reel'
  // A render that stops and goes on: what it could not go on from, or could not leave
  | 'render'

export interface PlanNote {
  code: NoteCode
  key: string | null
  message: string
}

export const note = (code: NoteCode, key: string | null, message: string): PlanNote => ({ code, key, message })

// For a note of a part (a reel's clip) told in the whole
export const noteIn = (where: string, told: PlanNote): PlanNote => ({ ...told, message: `${where}: ${told.message}` })
