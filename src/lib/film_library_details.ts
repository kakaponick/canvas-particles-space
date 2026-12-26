// Every meta.json of films/ as text, in one chunk the film mode fetches as it opens (film_library.ts,
// loadLibraryDetails), for a film's card. As text, so the page's own chunk keeps only the three keys the library's list
// reads from the same files.
export const META_TEXTS = import.meta.glob<string>(['/films/*/meta.json', '/films/*/takes/*/meta.json'], { eager: true, query: '?raw', import: 'default' })
