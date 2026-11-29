import { BrowserWindow, WebContentsView, session } from 'electron'
import { guardServiceView, openExternalSafe } from './links'
import { SECURE_WEB_PREFERENCES } from './security'
import { pathToFileURL } from 'url'
import type { Bounds } from '@shared/ipc'
import { partitionOf, type WebTab } from '@shared/webtabs'
import { persistSessionCookies } from './sessions'

const views = new Map<string, { view: WebContentsView; url: string }>()
let active: WebContentsView | null = null
const persisted = new Set<string>()

function create(win: BrowserWindow, tab: WebTab): WebContentsView {
  const partition = partitionOf(tab.id)
  // Neu angelegte Tabs sollen ihre Anmeldung ebenfalls über Neustarts behalten
  if (!persisted.has(partition)) {
    persisted.add(partition)
    persistSessionCookies(session.fromPartition(partition))
  }
  const view = new WebContentsView({ webPreferences: { ...SECURE_WEB_PREFERENCES, partition } })
  // Login-Popups (Microsoft/Shibboleth, AMBOSS inkl. Google/Apple-Anmeldung) bleiben in der App, alles andere
  // geht nur über https in den Standardbrowser; fremde Schemata werden nie geladen
  guardServiceView(view.webContents)
  view.webContents.loadURL(tab.url)
  views.set(tab.id, { view, url: tab.url })
  win.contentView.addChildView(view)
  return view
}

/** Für Partitionen, die schon beim Start bekannt sind (dort hängt persistSessionCookies bereits) */
export function markPersisted(partitions: string[]): void {
  partitions.forEach((p) => persisted.add(p))
}

export function showWeb(win: BrowserWindow, tab: WebTab, bounds: Bounds): void {
  if (active) active.setVisible(false)
  const entry = views.get(tab.id)
  // Wurde die Startseite in den Einstellungen geändert, dorthin wechseln
  if (entry && entry.url !== tab.url) {
    entry.url = tab.url
    entry.view.webContents.loadURL(tab.url)
  }
  const view = entry?.view ?? create(win, tab)
  view.setBounds(bounds)
  view.setVisible(true)
  active = view
}

/** Schließt die Ansicht und löscht Cookies, Storage und Cache der Partition. */
export async function resetPartition(win: BrowserWindow, partition: string, id?: string): Promise<void> {
  const view = id ? views.get(id)?.view : undefined
  if (view) {
    if (active === view) active = null
    views.delete(id!)
    win.contentView.removeChildView(view)
    view.webContents.close()
  }
  const ses = session.fromPartition(partition)
  await ses.clearStorageData()
  await ses.clearCache()
  await ses.clearAuthCache()
}

let docView: WebContentsView | null = null
let docUrl = ''

/** Zeigt eine lokale Datei (PDF, Bild, Text) mit dem eingebauten Chromium-Viewer. */
export function showFile(win: BrowserWindow, filePath: string, bounds: Bounds): void {
  if (!docView) {
    docView = new WebContentsView({ webPreferences: { ...SECURE_WEB_PREFERENCES, partition: 'doc-viewer' } })
    const wc = docView.webContents
    // Der Viewer darf nie wegnavigieren (z. B. durch Drag&Drop oder Links im Dokument)
    const stay = (details: { url: string; preventDefault(): void }) => {
      if (details.url !== docUrl) details.preventDefault()
    }
    wc.on('will-navigate', stay)
    wc.on('will-redirect', stay)
    wc.setWindowOpenHandler(({ url }) => {
      openExternalSafe(url)
      return { action: 'deny' }
    })
    win.contentView.addChildView(docView)
  }
  if (active && active !== docView) active.setVisible(false)
  const url = pathToFileURL(filePath).href
  if (url !== docUrl) {
    docUrl = url
    docView.webContents.loadURL(url)
  }
  docView.setBounds(bounds)
  docView.setVisible(true)
  active = docView
}

/** Lässt die Dokumentansicht ihre Datei loslassen (Windows sperrt geöffnete Dateien gegen das Löschen). */
export function releaseDocView(): void {
  if (!docView) return
  docUrl = ''
  void docView.webContents.loadURL('about:blank')
}

export function hideWeb(): void {
  active?.setVisible(false)
  active = null
}

export function navWeb(action: 'back' | 'forward' | 'reload'): void {
  const wc = active?.webContents
  if (!wc) return
  if (action === 'back') wc.navigationHistory.goBack()
  else if (action === 'forward') wc.navigationHistory.goForward()
  else wc.reload()
}
