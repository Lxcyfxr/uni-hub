import { kvGet, kvSet } from './db'
import { DEFAULT_WEB_TABS, partitionOf, validateWebTabs, type WebTab } from '@shared/webtabs'

const KEY = 'web.tabs'

/** Gespeicherte Web-Tabs; ohne (gültige) Einstellung die mitgelieferten */
export function listWebTabs(): WebTab[] {
  const raw = kvGet(KEY)
  if (raw) {
    try {
      return validateWebTabs(JSON.parse(raw))
    } catch (e) {
      console.warn('[Web-Tabs] gespeicherte Liste ungültig, Standard wird verwendet:', (e as Error).message)
    }
  }
  return DEFAULT_WEB_TABS.map((t) => ({ ...t }))
}

export function findWebTab(id: unknown): WebTab {
  const tab = listWebTabs().find((t) => t.id === id)
  if (!tab) throw new Error('Unbekannter Tab')
  return tab
}

/** Speichert die Liste und liefert die entfernten Tabs, deren Anmeldungen der Aufrufer löscht */
export function saveWebTabs(input: unknown): { tabs: WebTab[]; removed: WebTab[] } {
  const tabs = validateWebTabs(input)
  const removed = listWebTabs().filter((old) => !tabs.some((t) => t.id === old.id))
  kvSet(KEY, JSON.stringify(tabs))
  return { tabs, removed }
}

/** Alle Partitionen, die Anmeldungen enthalten können: mitgelieferte (auch wenn ausgeblendet) und eigene */
export function webPartitions(): string[] {
  return [...new Set([...DEFAULT_WEB_TABS, ...listWebTabs()].map((t) => partitionOf(t.id)))]
}
