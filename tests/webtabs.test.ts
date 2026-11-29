import { describe, expect, it } from 'vitest'
import { DEFAULT_WEB_TABS, MAX_WEB_TABS, isWebTabId, newWebTabId, partitionOf, validateWebTabs } from '@shared/webtabs'

describe('Web-Tabs', () => {
  it('mitgelieferte Tabs behalten ihre bisherigen Partitionen (Anmeldungen bleiben)', () => {
    expect(partitionOf('mail')).toBe('persist:outlook')
    expect(partitionOf('lehre')).toBe('persist:lehre')
    expect(validateWebTabs(DEFAULT_WEB_TABS)).toEqual(DEFAULT_WEB_TABS)
  })

  it('eigene Tabs bekommen eine eigene Partition', () => {
    const id = newWebTabId()
    expect(isWebTabId(id)).toBe(true)
    expect(partitionOf(id)).toBe(`persist:${id}`)
  })

  it('übernimmt gültige Einträge und entfernt Leerzeichen', () => {
    expect(validateWebTabs([{ id: 'web-abc123', name: ' Moodle ', url: ' https://moodle.example.de/ ' }])).toEqual([
      { id: 'web-abc123', name: 'Moodle', url: 'https://moodle.example.de/' }
    ])
  })

  it.each([
    ['kein https', [{ id: 'web-abc123', name: 'X', url: 'http://example.de' }]],
    ['Programm-Schema', [{ id: 'web-abc123', name: 'X', url: 'file:///C:/Windows/System32/calc.exe' }]],
    ['Zugangsdaten in der Adresse', [{ id: 'web-abc123', name: 'X', url: 'https://charite.de@angreifer.example/' }]],
    ['leerer Name', [{ id: 'web-abc123', name: '  ', url: 'https://example.de' }]],
    ['fremde Kennung (Partition)', [{ id: 'doc-viewer', name: 'X', url: 'https://example.de' }]],
    ['doppelte Kennung', [DEFAULT_WEB_TABS[0], DEFAULT_WEB_TABS[0]]],
    ['keine Liste', { id: 'mail' }]
  ])('lehnt ab: %s', (_name, input) => {
    expect(() => validateWebTabs(input)).toThrow()
  })

  it(`begrenzt auf ${MAX_WEB_TABS} Tabs`, () => {
    const many = Array.from({ length: MAX_WEB_TABS + 1 }, (_, i) => ({ id: `web-tab${String(i).padStart(4, '0')}`, name: 'X', url: 'https://example.de' }))
    expect(() => validateWebTabs(many)).toThrow()
  })
})
