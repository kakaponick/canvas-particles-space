// Which rows the Changed card lists and in which of its parts (deck/changed_list.tsx). A row stays where it was first
// listed while the card stands, whether it is put back or moved again, so nothing goes from under the pointer

// What the viewer changed; what the preset in use or the film sets apart from the defaults; what is kept on this device,
// in no preset
export type Part = 'changed' | 'set' | 'device'

export interface Listing {
  // What the settings are measured from: another preset or another film begins the list anew
  from: string
  rows: Readonly<Record<string, Part>>
}

export const NOTHING_LISTED: Listing = { from: '', rows: {} }

/** The rows listed with those of now among them; the listing itself where there is nothing to add */
export function listedWith (listing: Listing, from: string, now: Readonly<Partial<Record<Part, readonly string[]>>>): Listing {
  const listed = listing.from === from ? listing.rows : {}
  const added = Object.entries(now).flatMap(([part, keys]) => keys.filter(key => !(key in listed)).map(key => [key, part as Part] as const))
  return listing.from === from && added.length === 0 ? listing : { from, rows: { ...listed, ...Object.fromEntries(added) } }
}
