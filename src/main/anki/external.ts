import { shell } from 'electron'
import { existsSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import { isMac, isWin } from '../platform'

/** Übliche Installationsorte des echten Anki (ankiweb.net). Linux fehlt: dort öffnet shell.openPath Programme nicht, sondern zeigt sie an. */
function candidates(): string[] {
  if (isWin) {
    const env = process.env
    return [
      env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Programs', 'Anki', 'anki.exe'),
      env.ProgramFiles && join(env.ProgramFiles, 'Anki', 'anki.exe'),
      env['ProgramFiles(x86)'] && join(env['ProgramFiles(x86)'], 'Anki', 'anki.exe')
    ].filter((p): p is string => !!p)
  }
  if (isMac) return ['/Applications/Anki.app', join(homedir(), 'Applications', 'Anki.app')]
  return []
}

/** Pfad des installierten Anki oder null */
export function findAnki(): string | null {
  return candidates().find((p) => existsSync(p)) ?? null
}

/** Startet das installierte Anki über das Betriebssystem (kein eigener Prozessstart); false, wenn keins gefunden wurde */
export async function launchAnki(): Promise<boolean> {
  const path = findAnki()
  if (!path) return false
  const err = await shell.openPath(path)
  if (err) throw new Error(err)
  return true
}
