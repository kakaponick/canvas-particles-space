// A film's words read for an advert's devices where an explanation belongs (the space-scene skill's craft/words.md,
// "How a line is written"): a word of wonder standing where the fact's number would, a line about the film itself,
// two questions in one line. Each is a note of the plan and never a refusal, so a text the operator gave keeps its words.
import { note, type PlanNote } from './plan_notes'

// Stems, since \b knows no Cyrillic letter
const WONDER = /невероятн|удивительн|потрясающ|поразительн|ошеломля|\bamazing\b|\bincredible\b|\bastonishing\b|\bmind-blowing\b|\bstunning\b/iu
const ABOUT_ITSELF = /в этом (?:видео|ролике|фильме)|давайте разбер|\bin this (?:video|film)\b|\blet's dive\b/iu

/** Notes for each text (a line of the speech, a caption) written as an advert's. */
export function noteWording (texts: readonly { where: string, text: string }[], notes: PlanNote[]) {
  for (const { where, text } of texts) {
    const said = `${where} "${text.replace(/\n/g, ' ').slice(0, 32)}"`
    const wonder = WONDER.exec(text)
    if (wonder) notes.push(note('wording', where, `${said}: "${wonder[0]}…" stands where the fact's number would: say the number`))
    if (ABOUT_ITSELF.test(text)) notes.push(note('wording', where, `${said} speaks of the film itself: start on the first fact`))
    const questions = text.split('?').length - 1
    if (questions > 1) notes.push(note('wording', where, `${said} asks ${questions} questions in one line: ask one, and let the picture after it answer`))
  }
}
