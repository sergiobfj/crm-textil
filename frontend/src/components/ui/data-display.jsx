import { cloneElement, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { cx, useOverlayPosition } from './internal'

export function Avatar({ name, src, size = 'md', className }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  const normalizedName = name?.trim()
  const initials = (normalizedName || '?').split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return <span className={cx('fio-avatar', `fio-avatar--${size}`, className)} role="img" aria-label={normalizedName || 'Usuário'}>{src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : initials}</span>
}

export function Card({ title, actions, footer, children, className, headingAs: Heading = 'h3', ...props }) {
  return <section {...props} className={cx('fio-card', className)}>{(title || actions) && <header className="fio-card-header">{title && <Heading className="fio-section-title">{title}</Heading>}{actions}</header>}<div className="fio-card-body">{children}</div>{footer && <footer className="fio-card-footer">{footer}</footer>}</section>
}

export function MetricCard({ label, value, detail, tone = 'neutral', className }) {
  return <div className={cx('fio-metric', className)}><p className="fio-label">{label}</p><p className="fio-metric-value">{value}</p>{detail && <p className={cx('fio-metric-detail', tone !== 'neutral' && `fio-text-${tone}`)}>{detail}</p>}</div>
}

export function Table({ columns, rows = [], rowKey = 'id', caption, loading = false, emptyState = 'Nenhum registro encontrado.', className }) {
  const id = useId()
  return <div className={cx('fio-table-region', className)} role="region" aria-labelledby={id} tabIndex={0} aria-busy={loading || undefined}><table className="fio-table"><caption id={id}>{caption}</caption><thead><tr>{columns.map(column => <th key={column.key} scope="col" className={column.align === 'end' ? 'fio-align-end' : undefined}>{column.header}</th>)}</tr></thead><tbody>
    {loading ? <tr><td colSpan={columns.length}><span role="status">Carregando registros…</span></td></tr> : rows.length ? rows.map((row, index) => <tr key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? index}>{columns.map(column => <td key={column.key} className={column.align === 'end' ? 'fio-align-end' : undefined}>{column.render ? column.render(row[column.key], row) : row[column.key]}</td>)}</tr>) : <tr><td colSpan={columns.length}>{emptyState}</td></tr>}
  </tbody></table></div>
}

export function Tooltip({ children, content }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const timer = useRef(null)
  const anchorRef = useRef(null)
  const overlayRef = useRef(null)
  const hovered = useRef(false)
  const focused = useRef(false)
  const position = useOverlayPosition(open, anchorRef, overlayRef, 'center', 'top')
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const escape = event => { if (event.key === 'Escape') { event.preventDefault(); clearTimeout(timer.current); setOpen(false) } }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [open])
  const show = () => { clearTimeout(timer.current); setOpen(true) }
  const hide = () => { clearTimeout(timer.current); timer.current = setTimeout(() => { if (!hovered.current && !focused.current) setOpen(false) }, 150) }
  return <span ref={anchorRef} className="fio-tooltip-root" onMouseEnter={() => { hovered.current = true; show() }} onMouseLeave={() => { hovered.current = false; hide() }} onFocus={() => { focused.current = true; show() }} onBlur={() => { focused.current = false; hide() }}>
    {cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], open && id].filter(Boolean).join(' ') || undefined })}
    {open && createPortal(<span ref={overlayRef} style={position} className="fio-tooltip" id={id} role="tooltip" onMouseEnter={() => { hovered.current = true; show() }} onMouseLeave={() => { hovered.current = false; hide() }}>{content}</span>, anchorRef.current?.closest('dialog') || document.body)}
  </span>
}

export function Divider({ label, className }) {
  return label ? <div className={cx('fio-divider-label', className)}><span>{label}</span><hr className="fio-divider" /></div> : <hr className={cx('fio-divider', className)} />
}
