// Browser fixtures for scripts/verify-ui-kit.mjs. Never imported by application routes.
import { Fragment, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as UI from '../../src/components/ui'
import { Button as LegacyButton } from '../../src/components/ui/Button'
import { Badge as LegacyBadge } from '../../src/components/ui/Badge'

function Fixture({ config, update, record }) {
  if (config.kind === 'modal') return <>
    <UI.Button data-testid="opener" onClick={() => update({ open: true })}>Abrir teste</UI.Button>
    <UI.Button data-testid="other">Outro foco</UI.Button>
    {config.mounted !== false && <UI.Modal open={config.open} dismissible={config.dismissible} title="Diálogo de teste" onClose={() => update({ open: false })} footer={<UI.Button onClick={() => update({ open: false })}>Concluir teste</UI.Button>}>
      <UI.FormField label="Campo do teste"><UI.Input /></UI.FormField>
      <fieldset><legend>Escolha de teste</legend><UI.Radio name="fixture-radio" value="a" label="Primeira" defaultChecked /><UI.Radio name="fixture-radio" value="b" label="Segunda" /></fieldset>
      <details><summary>Detalhes do teste</summary>Conteúdo sintético.</details>
    </UI.Modal>}
  </>
  if (config.kind === 'tabs') return <>
    <UI.Tabs label="Abas de teste" items={config.items || []} defaultValue={config.defaultValue} value={config.controlled ? config.value : undefined} onValueChange={value => { record(value); if (config.controlled && config.acceptChanges) update({ value }) }} />
    <UI.Button data-testid="other">Outro foco</UI.Button>
  </>
  if (config.kind === 'kanban') {
    const children = {
      array: [], absent: undefined, null: null, false: false, nested: [null, false, []],
      fragment: <Fragment><Fragment>{null}</Fragment></Fragment>, whitespace: ' ', zero: 0,
      card: <UI.KanbanCard reference="R-001" title="Produto de teste" />,
    }[config.content]
    return <UI.KanbanColumn title="Etapa de teste" count={config.content === 'card' ? 1 : 0}>{children}</UI.KanbanColumn>
  }
  if (config.kind === 'coexistence') return <>
    <section data-testid="legacy"><LegacyButton>Legado</LegacyButton><LegacyBadge tone="sand">Legado</LegacyBadge></section>
    <section data-testid="official"><UI.Button>Oficial</UI.Button><UI.Badge tone="warning">Oficial</UI.Badge></section>
  </>
  return null
}

export function mountHarness(config = {}) {
  const host = document.createElement('section')
  host.dataset.testid = 'harness'
  host.setAttribute('aria-label', 'Verificações locais')
  const initialTrigger = document.createElement('button')
  initialTrigger.textContent = 'Acionador inicial'
  initialTrigger.dataset.testid = 'initial-trigger'
  host.append(initialTrigger)
  const slot = document.createElement('div')
  host.append(slot)
  document.body.append(host)
  if (config.focusBeforeMount) initialTrigger.focus()
  const root = createRoot(slot)
  const events = []
  let current = config
  const update = patch => {
    current = { ...current, ...patch }
    root.render(<StrictMode><Fixture config={current} update={update} record={value => events.push(value)} /></StrictMode>)
  }
  update({})
  return { update, events, unmount: () => { root.unmount(); host.remove() } }
}
