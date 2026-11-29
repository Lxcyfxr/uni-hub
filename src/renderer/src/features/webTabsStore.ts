import { create } from 'zustand'
import { DEFAULT_WEB_TABS, type WebTab } from '@shared/webtabs'

/** Web-Tabs der Seitenleiste; startet mit den mitgelieferten, damit die Leiste nicht flackert, bis die gespeicherten geladen sind */
export const useWebTabs = create<{
  tabs: WebTab[]
  load: () => Promise<void>
  save: (tabs: WebTab[]) => Promise<void>
}>((set) => ({
  tabs: DEFAULT_WEB_TABS.map((t) => ({ ...t })),
  load: async () => set({ tabs: await window.uni.web.list() }),
  save: async (tabs) => set({ tabs: await window.uni.web.save(tabs) })
}))
