// Which body of the star system the editor is asked to open from elsewhere: a card that holds the look of a kind of body leads to
// each of them by it. The editor may not be built yet when it is asked (setting_system.tsx), so it reads what was asked last
import { create } from 'zustand'

export const useOpenBody = create<{ name: string, asked: number }>(() => ({ name: '', asked: 0 }))

export const askBody = (name: string) => useOpenBody.setState(({ asked }) => ({ name, asked: asked + 1 }))
