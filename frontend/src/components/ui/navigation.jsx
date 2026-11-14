import { cloneElement, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronLeft, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import logo from '../../assets/brand/fio-logo-principal.svg'
import { IconButton } from './actions'
import { Button } from './button-control'
import { cx, useControllable, useOverlayPosition } from './internal'

export function Sidebar({ groups = [], activeId, onSelect, companyName, collapsed = false, onCollapsedChange, footer, label = 'Navegação principal', embedded = false, className }) {
  const Container = embedded ? 'div' : 'aside'
  return <Container aria-label={embedded ? undefined : label} className={cx('fio-sidebar', collapsed && 'fio-sidebar--collapsed', className)}>
    <div className="fio-sidebar-brand"><img src={logo} width="40" height="40" alt="FIO" />{!collapsed && companyName && <span>{companyName}</span>}</div>
    <nav aria-label={label} className="fio-sidebar-nav">{groups.map(group => <div className="fio-sidebar-group" key={group.id || group.label}>
      {group.label && !collapsed && <p className="fio-sidebar-group-label">{group.label}</p>}
      {group.items.map(item => {
        const Tag = item.href ? 'a' : 'button'
        return <Tag key={item.id} type={item.href ? undefined : 'button'} href={item.href} className={cx('fio-sidebar-item', activeId === item.id && 'is-active')} aria-current={activeId === item.id ? 'page' : undefined} aria-label={collapsed ? item.label : undefined} title={collapsed ? item.label : undefined} onClick={() => onSelect?.(item.id)}>
          {item.icon && <span className="fio-icon" aria-hidden="true">{item.icon}</span>}{!collapsed && <span>{item.label}</span>}
        </Tag>
      })}
    </div>)}</nav>
    <div className="fio-sidebar-footer">{footer}{onCollapsedChange && <IconButton label={collapsed ? 'Expandir navegação' : 'Recolher navegação'} onClick={() => onCollapsedChange(!collapsed)}>{collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</IconButton>}</div>
  </Container>
}

export function Topbar({ title, breadcrumb, leading, actions, headingAs: Heading = 'p', className }) {
  return <header className={cx('fio-topbar', className)}><div className="fio-topbar-context">{leading}<div>{breadcrumb}{title && <Heading className="fio-topbar-title">{title}</Heading>}</div></div><div className="fio-topbar-actions">{actions}</div></header>
}

export function Breadcrumb({ items = [], label = 'Caminho de navegação' }) {
  return <nav aria-label={label} className="fio-breadcrumb"><ol>{items.map((item, index) => <li key={item.id || `${item.label}-${index}`}>
    {index > 0 && <span aria-hidden="true">/</span>}{index === items.length - 1 ? <span aria-current="page">{item.label}</span> : item.href ? <a href={item.href}>{item.label}</a> : <span>{item.label}</span>}
  </li>)}</ol></nav>
}

export function Tabs({ items = [], value, defaultValue, onValueChange, label = 'Abas', className }) {
  const id = useId()
  const first = items.find(item => !item.disabled)?.id
  const [requested, setRequested] = useControllable(value, defaultValue ?? first ?? null, onValueChange)
  const buttons = useRef(new Map())
  const rootRef = useRef(null)
  const focusedWithin = useRef(false)
  const lastRecovery = useRef(null)
  const enabled = items.filter(item => !item.disabled)
  const active = enabled.some(item => item.id === requested) ? requested : first ?? null
  useEffect(() => {
    if (Object.is(requested, active)) { lastRecovery.current = null; return }
    if (focusedWithin.current && document.activeElement === document.body) {
      buttons.current.get(active)?.focus()
    }
    const previous = lastRecovery.current
    if (previous && Object.is(previous.requested, requested) && Object.is(previous.active, active)) return
    lastRecovery.current = { requested, active }
    // Controlled parents own value; notify once per recovery while rendering a
    // usable fallback immediately. Uncontrolled state is repaired by the same setter.
    setRequested(active)
  }, [requested, active, setRequested])
  const setActive = next => setRequested(next)
  const navigate = (event, currentId) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const index = enabled.findIndex(item => item.id === currentId)
    const next = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled.at(-1) : enabled[(index + (event.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length]
    if (next) { setActive(next.id); buttons.current.get(next.id)?.focus() }
  }
  return <div ref={rootRef} className={cx('fio-tabs', className)} onFocusCapture={() => { focusedWithin.current = true }} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) focusedWithin.current = false }}>
    {items.length > 0 && <div role="tablist" aria-label={label} className="fio-tab-list">{items.map(item => <button key={item.id} ref={node => { if (node) buttons.current.set(item.id, node); else buttons.current.delete(item.id) }} type="button" role="tab" id={`${id}-tab-${item.id}`} aria-controls={`${id}-panel-${item.id}`} aria-selected={active === item.id} tabIndex={active === item.id ? 0 : -1} disabled={item.disabled} onClick={() => setActive(item.id)} onKeyDown={event => navigate(event, item.id)}>{item.label}</button>)}</div>}
    {items.map(item => <div key={item.id} role="tabpanel" id={`${id}-panel-${item.id}`} aria-labelledby={`${id}-tab-${item.id}`} hidden={active !== item.id} tabIndex={0} className="fio-tab-panel">{item.content}</div>)}
  </div>
}

export function DropdownMenu({ label = 'Ações', items = [], trigger, align = 'end' }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const focusLast = useRef(false)
  const position = useOverlayPosition(open, triggerRef, menuRef, align)
  useEffect(() => {
    if (!open || position.visibility !== 'visible') return
    const buttons = menuRef.current?.querySelectorAll('[role="menuitem"]:not(:disabled)')
    const target = (focusLast.current ? buttons?.[buttons.length - 1] : buttons?.[0]) || menuRef.current
    target?.focus()
    const outside = event => { if (!root.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, position.visibility])
  const close = () => { setOpen(false); triggerRef.current?.focus() }
  const triggerProps = { ref: triggerRef, 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': open ? id : undefined, onClick: () => { focusLast.current = false; setOpen(!open) }, onKeyDown: event => {
    if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); focusLast.current = event.key === 'ArrowUp'; setOpen(true) }
  } }
  return <div className="fio-dropdown" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && !menuRef.current?.contains(event.relatedTarget)) setOpen(false) }}>
    {trigger ? cloneElement(trigger, triggerProps) : <Button variant="secondary" trailingIcon={<ChevronDown />} {...triggerProps}>{label}</Button>}
    {open && createPortal(<div id={id} ref={menuRef} style={position} role="menu" tabIndex={-1} aria-label={label} className="fio-menu" onKeyDown={event => {
      const buttons = [...menuRef.current.querySelectorAll('[role="menuitem"]:not(:disabled)')]
      const index = buttons.indexOf(document.activeElement)
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() }
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault()
        const next = event.key === 'Home' ? buttons[0] : event.key === 'End' ? buttons.at(-1) : buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]
        next?.focus()
      }
      if (event.key === 'Tab') { setOpen(false); triggerRef.current?.focus() }
    }}>{items.map((item, index) => item.separator ? <div key={item.id || index} role="separator" className="fio-menu-separator" /> : <button key={item.id || index} type="button" role="menuitem" tabIndex={-1} disabled={item.disabled} className={cx('fio-menu-item', item.danger && 'fio-text-danger')} onClick={() => { close(); item.onSelect?.() }}>{item.icon && <span className="fio-icon" aria-hidden="true">{item.icon}</span>}{item.label}</button>)}</div>, triggerRef.current?.closest('dialog') || document.body)}
  </div>
}

export function Pagination({ page, pageCount, onPageChange, label = 'Paginação' }) {
  return <nav className="fio-pagination" aria-label={label}><IconButton label="Página anterior" disabled={page <= 1} onClick={() => onPageChange?.(page - 1)}><ChevronLeft /></IconButton><span aria-live="polite">Página {page} de {Math.max(1, pageCount)}</span><IconButton label="Próxima página" disabled={page >= pageCount} onClick={() => onPageChange?.(page + 1)}><ChevronRight /></IconButton></nav>
}
