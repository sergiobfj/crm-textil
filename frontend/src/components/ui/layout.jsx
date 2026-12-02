import { Children, Fragment, isValidElement, useId, useState } from 'react'
import { Menu } from 'lucide-react'
import { IconButton } from './actions'
import { Badge } from './badge-status'
import { SearchInput } from './forms'
import { Modal } from './feedback'
import { Sidebar, Topbar } from './navigation'
import { cx, useCompactShell, useControllable } from './internal'

export function FilterBar({ children, search, actions, label = 'Filtros', className }) {
  return <div role="group" aria-label={label} className={cx('fio-filter-bar', className)}>{search && <SearchInput aria-label={search.label || 'Buscar registros'} placeholder={search.placeholder || 'Buscar'} value={search.value} defaultValue={search.defaultValue} onValueChange={search.onValueChange} />}<div className="fio-filter-controls">{children}</div>{actions && <div className="fio-filter-actions">{actions}</div>}</div>
}

export function PageHeader({ title, description, breadcrumb, actions, headingAs: Heading = 'h1', className }) {
  return <header className={cx('fio-page-header', className)}><div>{breadcrumb}<Heading className="fio-page-title">{title}</Heading>{description && <p>{description}</p>}</div>{actions && <div className="fio-page-actions">{actions}</div>}</header>
}

function hasContent(children) {
  return Children.toArray(children).some(child => {
    if (isValidElement(child) && child.type === Fragment) return hasContent(child.props.children)
    return typeof child !== 'string' || child.trim().length > 0
  })
}

export function KanbanColumn({ title, count, children, empty = 'Nenhuma remessa nesta etapa.', tone = 'neutral', className }) {
  const id = useId()
  return <section className={cx('fio-kanban-column', `fio-kanban-column--${tone}`, className)} aria-labelledby={id}><header><h3 id={id}>{title}</h3>{count !== undefined && <Badge tone="neutral">{count}</Badge>}</header><div className="fio-kanban-items">{hasContent(children) ? children : <p className="fio-kanban-empty">{empty}</p>}</div></section>
}

export function KanbanCard({ reference, title, status, meta = [], actions, headingAs: Heading = 'h4', className }) {
  return <article className={cx('fio-kanban-card', className)}><div className="fio-kanban-card-top"><span className="fio-label">{reference}</span>{status && <Badge tone={status.tone}>{status.label}</Badge>}</div><Heading className="fio-kanban-card-title">{title}</Heading>{meta.length > 0 && <dl>{meta.map(item => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>}{actions && <div className="fio-kanban-card-actions">{actions}</div>}</article>
}

export function AppShell({ sidebar, topbar, children, collapsed, defaultCollapsed = false, onCollapsedChange, embedded = false, className }) {
  const [shellRef, compact] = useCompactShell()
  const [isCollapsed, setCollapsed] = useControllable(collapsed, defaultCollapsed, onCollapsedChange)
  const [mobileOpen, setMobileOpen] = useState(false)
  const id = useId()
  const Content = embedded ? 'div' : 'main'
  const navigation = <Sidebar {...sidebar} embedded={embedded || compact} collapsed={compact ? false : isCollapsed} onCollapsedChange={compact ? undefined : setCollapsed} onSelect={item => { sidebar?.onSelect?.(item); setMobileOpen(false) }} />
  return <div ref={shellRef} className={cx('fio-shell', embedded && 'fio-shell--embedded', className)} data-compact={compact} data-collapsed={isCollapsed}>
    {!embedded && <a className="fio-skip-link" href={`#${id}`}>Ir para o conteúdo</a>}
    {!compact && navigation}<div className="fio-shell-workspace"><Topbar {...topbar} leading={compact ? <IconButton label="Abrir navegação" aria-haspopup="dialog" onClick={() => setMobileOpen(true)}><Menu /></IconButton> : topbar?.leading} /><Content id={id} tabIndex={-1} className="fio-shell-content">{children}</Content></div>
    <Modal open={compact && mobileOpen} onClose={() => setMobileOpen(false)} title="Navegação" className="fio-navigation-dialog">{navigation}</Modal>
  </div>
}
