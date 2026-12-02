import { useEffect, useRef, useState } from 'react'
import { BookOpen, Component, Copy, Layers, Palette } from 'lucide-react'
import * as UI from '../components/ui'
import { categories, components, getExampleCode } from '../features/design-system/registry'
import { ComponentDemo } from '../features/design-system/ComponentDemo'
import { Compositions } from '../features/design-system/Compositions'
import { Foundations } from '../features/design-system/Foundations'
import '../styles/design-system.css'

const readCategory = () => {
  const hash = window.location.hash.slice(1)
  return categories.some(category => category.id === hash) ? hash : 'fundamentos'
}

function ComponentExample({ component, notify }) {
  const code = getExampleCode(component)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); notify('Exemplo copiado.') }
    catch { notify('A cópia não está disponível. Selecione o código para copiar manualmente.', 'warning') }
  }
  return <UI.Card id={`component-${component.name}`} data-component={component.name} className="fio-component-example" headingAs="h2" title={component.name} actions={<UI.IconButton label={`Copiar exemplo de ${component.name}`} onClick={copy}><Copy /></UI.IconButton>}>
    <p className="fio-component-purpose">{component.purpose}</p><div className="fio-component-demo"><ComponentDemo name={component.name} notify={notify} /></div>
    <details className="fio-component-docs"><summary>Como usar {component.name}</summary><p>{component.guidance}</p><h3>Importação e JSX</h3><pre><code>{code}</code></pre><h3>Propriedades</h3><dl>{component.props.split('; ').map(property => { const separator = property.indexOf(':'); return <div key={property}>{separator >= 0 ? <><dt>{property.slice(0, separator)}</dt><dd>{property.slice(separator + 1).trim()}</dd></> : <dd>{property}</dd>}</div> })}</dl></details>
  </UI.Card>
}

export default function DesignSystemPage() {
  const expanded = new URLSearchParams(window.location.search).has('preview')
  const [active, setActive] = useState(readCategory)
  const [toast, setToast] = useState(null)
  const heading = useRef(null)
  const selected = categories.find(category => category.id === active)
  const notify = (message, tone = 'info') => setToast({ message, tone, id: Date.now() })
  useEffect(() => {
    document.title = expanded ? 'FIO UI Kit | Prévia de interface' : 'FIO UI Kit | Design System'
    const sync = () => setActive(readCategory())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [expanded])
  const selectCategory = id => {
    window.history.replaceState(null, '', `#${id}`)
    setActive(id)
    requestAnimationFrame(() => { heading.current?.focus(); window.scrollTo({ top: 0, behavior: 'instant' }) })
  }
  const groups = [{ id: 'library', label: 'Biblioteca', items: categories.map(category => ({ id: category.id, label: category.label, icon: category.id === 'fundamentos' ? <Palette /> : category.id === 'composicoes' ? <Layers /> : <Component /> })) }]
  if (expanded) return <><Compositions expanded notify={notify} /><UI.Toast key={toast?.id || 'empty'} open={Boolean(toast)} onDismiss={() => setToast(null)} title={toast?.message} tone={toast?.tone || 'info'} /></>
  return <UI.AppShell className="fio-catalog" sidebar={{ companyName: 'UI Kit', groups, activeId: active, onSelect: selectCategory, label: 'Categorias do Design System', footer: <span className="fio-catalog-sidebar-note">Visual Foundation</span> }} topbar={{ title: 'Design System', actions: <><span className="fio-catalog-environment">Ambiente de desenvolvimento</span><UI.Tooltip content="Esta biblioteca não é incluída no build público."><UI.IconButton label="Sobre o catálogo" onClick={() => notify('Catálogo local de componentes. Sem conexão com APIs.')}><BookOpen /></UI.IconButton></UI.Tooltip></> }}>
    <div className="fio-catalog-content"><div ref={heading} tabIndex={-1} className="fio-catalog-heading"><UI.PageHeader title={selected.label} description={selected.description} /><p className="fio-catalog-context">FIO UI Kit · {components.length} componentes · React</p></div>
      {active === 'fundamentos' ? <Foundations /> : active === 'composicoes' ? <Compositions notify={notify} /> : <div className="fio-reference-stack">{components.filter(component => component.category === active).map(component => <ComponentExample key={component.name} component={component} notify={notify} />)}</div>}
      <footer className="fio-catalog-footer"><span>Componentes de apresentação. Regras e integrações pertencem à aplicação.</span><a href="https://seccolab.com.br" target="_blank" rel="noopener noreferrer">Criado por SECCO</a></footer>
    </div><UI.Toast key={toast?.id || 'empty'} open={Boolean(toast)} onDismiss={() => setToast(null)} title={toast?.message} tone={toast?.tone || 'info'} />
  </UI.AppShell>
}
