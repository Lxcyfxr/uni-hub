import { useEffect, useState } from 'react'
import { App, Button, Card, Checkbox, Input, Space, Typography } from 'antd'
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined, UndoOutlined } from '@ant-design/icons'
import { DEFAULT_WEB_TABS, MAX_WEB_TABS, newWebTabId, validateWebTabs, type WebTab } from '@shared/webtabs'
import { useWebTabs } from './webTabsStore'

/** Ohne Schema eingegebene Adressen („moodle.example.de“) bekommen https:// vorangestellt */
const withScheme = (url: string) => {
  const u = url.trim()
  return u && !/^[a-z][a-z0-9+.-]*:/i.test(u) ? `https://${u}` : u
}

/** '0' = Warnung beim Entfernen eines Tabs nicht mehr zeigen */
const WARN_KEY = 'ui.webTabsDeleteWarn'

const cleanErr = (e: unknown) => String((e as Error)?.message ?? e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')

/** Name, Startseite und Reihenfolge der Web-Tabs bearbeiten, Tabs hinzufügen und entfernen */
export function WebTabsSettings() {
  const { message, modal } = App.useApp()
  const { tabs, save } = useWebTabs()
  const [draft, setDraft] = useState<WebTab[]>(tabs)
  const [busy, setBusy] = useState(false)
  const [warn, setWarn] = useState(true)
  useEffect(() => setDraft(tabs), [tabs])
  useEffect(() => {
    window.uni.ui.get(WARN_KEY).then((v) => setWarn(v !== '0'))
  }, [])

  const dirty = JSON.stringify(draft) !== JSON.stringify(tabs)
  const drop = (id: string) => setDraft((d) => d.filter((x) => x.id !== id))

  // Warnt vor dem Entfernen; die Löschung selbst passiert erst beim Speichern
  const askRemove = (t: WebTab) => {
    // Gerade erst hinzugefügte, noch nicht gespeicherte Tabs haben keine Daten
    if (!warn || !tabs.some((s) => s.id === t.id)) return drop(t.id)
    let dontAsk = false
    modal.confirm({
      title: `„${t.name || 'Tab'}“ entfernen?`,
      content: (
        <>
          <Typography.Paragraph>
            Beim Speichern werden auch die Anmeldung und alle gespeicherten Daten dieses Tabs gelöscht. Das lässt sich nicht rückgängig machen.
          </Typography.Paragraph>
          <Checkbox onChange={(e) => (dontAsk = e.target.checked)}>Nicht mehr anzeigen</Checkbox>
        </>
      ),
      okText: 'Entfernen',
      okButtonProps: { danger: true },
      cancelText: 'Abbrechen',
      onOk: () => {
        if (dontAsk) {
          setWarn(false)
          window.uni.ui.set(WARN_KEY, '0').catch(() => {})
        }
        drop(t.id)
      }
    })
  }
  const update = (i: number, patch: Partial<WebTab>) => setDraft((d) => d.map((t, j) => (j === i ? { ...t, ...patch } : t)))
  const move = (i: number, by: number) =>
    setDraft((d) => {
      const next = [...d]
      const [t] = next.splice(i, 1)
      next.splice(i + by, 0, t)
      return next
    })

  const submit = async () => {
    setBusy(true)
    try {
      await save(validateWebTabs(draft.map((t) => ({ ...t, url: withScheme(t.url) }))))
      message.success('Web-Tabs gespeichert')
    } catch (e) {
      message.error(cleanErr(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Web-Tabs" style={{ marginBottom: 16 }}>
      <Typography.Paragraph type="secondary">
        Webseiten in der Seitenleiste: Name und Startseite lassen sich ändern, eigene Seiten hinzufügen. Jeder Tab hat eine eigene Anmeldung. Wird ein Tab
        entfernt, werden auch seine Anmeldung und gespeicherten Daten gelöscht.
      </Typography.Paragraph>
      <Space direction="vertical" style={{ width: '100%' }}>
        {draft.map((t, i) => (
          <Space.Compact key={t.id} style={{ width: '100%' }}>
            <Input
              aria-label="Name"
              placeholder="Name"
              value={t.name}
              maxLength={40}
              onChange={(e) => update(i, { name: e.target.value })}
              style={{ width: '32%' }}
            />
            <Input
              aria-label="Adresse"
              placeholder="https://…"
              value={t.url}
              maxLength={2000}
              onChange={(e) => update(i, { url: e.target.value })}
              onBlur={() => update(i, { url: withScheme(t.url) })}
            />
            <Button icon={<ArrowUpOutlined />} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Nach oben" />
            <Button icon={<ArrowDownOutlined />} disabled={i === draft.length - 1} onClick={() => move(i, 1)} aria-label="Nach unten" />
            <Button danger icon={<DeleteOutlined />} onClick={() => askRemove(t)} aria-label="Entfernen" />
          </Space.Compact>
        ))}
      </Space>
      <Space wrap style={{ marginTop: 16 }}>
        <Button
          icon={<PlusOutlined />}
          disabled={draft.length >= MAX_WEB_TABS}
          onClick={() => setDraft((d) => [...d, { id: newWebTabId(), name: '', url: '' }])}
        >
          Tab hinzufügen
        </Button>
        <Button icon={<UndoOutlined />} onClick={() => setDraft(DEFAULT_WEB_TABS.map((t) => ({ ...t })))}>
          Standard wiederherstellen
        </Button>
        {dirty && <Button onClick={() => setDraft(tabs)}>Verwerfen</Button>}
        {!warn && (
          <Button
            type="link"
            onClick={() => {
              setWarn(true)
              window.uni.ui.set(WARN_KEY, '1').catch(() => {})
            }}
          >
            Warnung beim Entfernen wieder anzeigen
          </Button>
        )}
        <Button type="primary" disabled={!dirty} loading={busy} onClick={submit}>
          Speichern
        </Button>
      </Space>
    </Card>
  )
}
