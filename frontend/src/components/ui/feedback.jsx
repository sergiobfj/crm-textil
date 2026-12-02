import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { Button } from './button-control'
import { IconButton } from './actions'
import { cx, LoadingMark } from './internal'

const toneIcons = { success: CircleCheck, warning: CircleAlert, danger: CircleAlert, info: Info }

export function Alert({ tone = 'info', title, children, action, onDismiss, className, role = 'status' }) {
  const Icon = toneIcons[tone] || Info
  return <div className={cx('fio-alert', `fio-tone--${tone}`, className)} role={role}><Icon className="fio-icon" aria-hidden="true" /><div className="fio-alert-content">{title && <p className="fio-alert-title">{title}</p>}{children && <div>{children}</div>}{action}</div>{onDismiss && <IconButton label="Fechar aviso" onClick={onDismiss}><X /></IconButton>}</div>
}

export function Spinner({ label = 'Carregando', className }) {
  return <span className={cx('fio-spinner', className)} role="status"><LoadingMark /><span className="fio-sr-only">{label}</span></span>
}

export function Skeleton({ width, height = 'var(--space-16)', className, ...props }) {
  return <span {...props} aria-hidden="true" className={cx('fio-skeleton', className)} style={{ width, height, ...props.style }} />
}

export function Modal({ open, onClose, title, description, children, footer, initialFocusRef, dismissible = true, className }) {
  const id = useId()
  const dialogRef = useRef(null)
  // Callback identity changes must not close and reopen a focused dialog.
  const initialFocus = useRef(initialFocusRef)
  initialFocus.current = initialFocusRef
  useLayoutEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const trigger = document.activeElement
    dialog.showModal()
    initialFocus.current?.current?.focus()
    // One focus restoration per open session. Layout cleanup retains the DOM ref
    // on unmount and also supports StrictMode's setup/cleanup/setup cycle.
    return () => {
      if (!dialog.open) return
      dialog.close()
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [open])
  return createPortal(<dialog ref={dialogRef} className={cx('fio-modal', className)} aria-labelledby={`${id}-title`} aria-describedby={description ? `${id}-description` : undefined} onKeyDown={event => {
    if (event.key !== 'Tab' || event.defaultPrevented) return
    const candidates = [...event.currentTarget.querySelectorAll('a[href],area[href],button,input,select,textarea,summary,[contenteditable="true"],[tabindex]')].filter(element =>
      !element.matches(':disabled') && !element.closest('[inert]') && element.tabIndex >= 0 &&
      element.getClientRects().length > 0 && !['hidden', 'collapse'].includes(getComputedStyle(element).visibility),
    )
    const focusable = candidates.filter(element => {
      if (element.type !== 'radio' || !element.name) return true
      const group = candidates.filter(candidate => candidate.type === 'radio' && candidate.name === element.name && candidate.form === element.form)
      return element === (group.find(radio => radio.checked) || group[0])
    })
    const first = focusable[0]
    const last = focusable.at(-1)
    if (!first) { event.preventDefault(); event.currentTarget.focus() }
    else if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }} onCancel={event => { event.preventDefault(); if (dismissible) onClose?.() }} onClick={event => {
    if (event.target !== event.currentTarget || !dismissible) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose?.()
  }}>
    <header className="fio-modal-header"><h2 id={`${id}-title`} className="fio-section-title">{title}</h2>{dismissible && <IconButton label="Fechar diálogo" onClick={onClose}><X /></IconButton>}</header>
    {description && <p id={`${id}-description`} className="fio-modal-description">{description}</p>}<div className="fio-modal-body">{children}</div>{footer && <footer className="fio-modal-footer">{footer}</footer>}
  </dialog>, document.body)
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Confirmar ação', description, confirmLabel = 'Confirmar', cancelLabel = 'Cancelar', danger = false, loading = false }) {
  const cancelRef = useRef(null)
  return <Modal open={open} onClose={onClose} title={title} description={description} dismissible={!loading} initialFocusRef={cancelRef} footer={<><Button ref={cancelRef} variant="secondary" disabled={loading} onClick={onClose}>{cancelLabel}</Button><Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmLabel}</Button></>} />
}

export function Toast({ open, onDismiss, title, children, tone = 'info', duration = 6000 }) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const dismiss = useRef(onDismiss)
  dismiss.current = onDismiss
  useEffect(() => { if (!open) { setHovered(false); setFocused(false) } }, [open])
  useEffect(() => {
    if (!open || hovered || focused || duration === 0) return
    const timer = setTimeout(() => dismiss.current?.(), duration)
    return () => clearTimeout(timer)
  }, [open, duration, hovered, focused])
  if (!open) return null
  return createPortal(<div className="fio-toast" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocus={() => setFocused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}><Alert tone={tone} title={title} onDismiss={onDismiss} role={tone === 'danger' ? 'alert' : 'status'}>{children}</Alert></div>, document.body)
}

export function EmptyState({ title, description, action, icon, className }) {
  return <div className={cx('fio-empty-state', className)}>{icon && <span className="fio-empty-icon" aria-hidden="true">{icon}</span>}<h3 className="fio-section-title">{title}</h3>{description && <p>{description}</p>}{action}</div>
}
