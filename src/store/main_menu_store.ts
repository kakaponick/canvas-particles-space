// Whether the main menu stands (deck/main_menu.tsx): Escape opens it once there is nothing left for Escape to put away
// (workspace.tsx), and so does the bar's last button. `byKey`: a key asked for it, so the focus goes to its first item
import { create } from 'zustand'

interface MainMenuState {
  open: boolean
  byKey: boolean
}

export const useMainMenu = create<MainMenuState>(() => ({ open: false, byKey: false }))
export const openMainMenu = (byKey: boolean) => useMainMenu.setState({ open: true, byKey })
export const closeMainMenu = () => useMainMenu.setState({ open: false })
