import { isSafeExternalUrl } from './urls'

/** Ein Web-Tab in der Seitenleiste: Name und Startseite legt der Nutzer in den Einstellungen fest. */
export interface WebTab {
  id: string
  name: string
  url: string
}

/** Mitgelieferte Tabs; ihre Kennungen bleiben fest, damit Anmeldungen und Download-Übernahme (Exchange, lehre.charite) erhalten bleiben */
export const DEFAULT_WEB_TABS: readonly WebTab[] = [
  { id: 'mail', name: 'Exchange', url: 'https://oow.charite.de/owa/' },
  { id: 'lehre', name: 'lehre.charite', url: 'https://lehre.charite.de/' },
  { id: 'amboss', name: 'AMBOSS', url: 'https://next.amboss.com/de' },
  { id: 'moses', name: 'MOSES', url: 'https://moses.charite.de/' }
]

/** Partitionen der mitgelieferten Tabs (Namen aus früheren Versionen, damit bestehende Anmeldungen bleiben) */
const BUILTIN_PARTITIONS: Record<string, string> = {
  mail: 'persist:outlook',
  lehre: 'persist:lehre',
  amboss: 'persist:amboss',
  moses: 'persist:moses'
}

export const MAX_WEB_TABS = 20
const CUSTOM_ID = /^web-[a-z0-9]{6,16}$/

/** Jeder Tab hat seine eigene Partition: Cookies und Anmeldungen bleiben zwischen den Seiten getrennt */
export function partitionOf(id: string): string {
  return BUILTIN_PARTITIONS[id] ?? `persist:${id}`
}

export function isWebTabId(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(BUILTIN_PARTITIONS, id) || CUSTOM_ID.test(id)
}

export function newWebTabId(): string {
  return 'web-' + Math.random().toString(36).slice(2, 10).padEnd(8, '0')
}

/** Prüft eine vom Nutzer bearbeitete Liste; wirft mit verständlicher Meldung. Nur https, damit kein Programm-Schema geladen wird. */
export function validateWebTabs(v: unknown): WebTab[] {
  if (!Array.isArray(v)) throw new Error('Ungültige Tab-Liste')
  if (v.length > MAX_WEB_TABS) throw new Error(`Höchstens ${MAX_WEB_TABS} Web-Tabs`)
  const seen = new Set<string>()
  return v.map((t: unknown) => {
    const { id, name, url } = (t ?? {}) as Record<string, unknown>
    if (typeof id !== 'string' || !isWebTabId(id) || seen.has(id)) throw new Error('Ungültige Tab-Kennung')
    seen.add(id)
    const n = typeof name === 'string' ? name.trim() : ''
    if (!n || n.length > 40) throw new Error('Jeder Tab braucht einen Namen (höchstens 40 Zeichen)')
    const u = typeof url === 'string' ? url.trim() : ''
    if (u.length > 2000 || !isSafeExternalUrl(u)) throw new Error(`„${n}“: Die Adresse muss mit https:// beginnen`)
    return { id, name: n, url: u }
  })
}
