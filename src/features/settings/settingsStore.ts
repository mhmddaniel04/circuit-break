import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface SettingsState {
  sound: boolean;
  /** Shows 0 / 1 on every wire, so signals don't depend on colour alone. */
  colorBlind: boolean;
  /** One-time guides the player has already finished, e.g. 'truthTable'. */
  guidesSeen: string[];
  setSound: (on: boolean) => void;
  setColorBlind: (on: boolean) => void;
  markGuideSeen: (guide: string) => void;
}

/** Player settings, saved in the browser. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      sound: true,
      colorBlind: false,
      guidesSeen: [],
      setSound: (sound) => set({ sound }),
      setColorBlind: (colorBlind) => set({ colorBlind }),
      markGuideSeen: (guide) =>
        set((state) =>
          state.guidesSeen.includes(guide) ? state : { guidesSeen: [...state.guidesSeen, guide] },
        ),
    }),
    {
      name: 'cb.settings',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ sound, colorBlind, guidesSeen }) => ({ sound, colorBlind, guidesSeen }),
    },
  ),
);
