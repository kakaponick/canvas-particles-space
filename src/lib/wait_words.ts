// How long a line that waits has stood is shown once it has stood this long, s: a wait that ends sooner needs no clock
// (the first load's line does the same, scene_loading.tsx)
const ELAPSED_AFTER_S = 3

// How long the line has stood, in words, after a space; empty until that says anything
export const stoodWords = (seconds: number) =>
  seconds < ELAPSED_AFTER_S ? '' : seconds < 60 ? ` ${seconds} s` : ` ${Math.floor(seconds / 60)} min ${seconds % 60} s`
