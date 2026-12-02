import { create } from 'zustand'

// The WGM lab is a separate full-screen mode; its physical controls live with the mode.
interface WgmState {
  open: boolean
  setOpen: (open: boolean) => void
}

export const useWgmStore = create<WgmState>((set) => ({
  open: false,
  setOpen: (open) => set({ open })
}))
