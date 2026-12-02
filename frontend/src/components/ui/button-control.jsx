import { forwardRef } from 'react'
import { cx, LoadingMark } from './internal'

// Official UI Kit control. Legacy imports remain in Button.jsx.
export const Button = forwardRef(function Button({ children, variant = 'primary', size = 'md', className, href, loading = false, disabled = false, leadingIcon, trailingIcon, type = 'button', onClick, ...props }, ref) {
  const unavailable = disabled || loading
  const rel = props.target === '_blank' ? [...new Set([...(props.rel || '').split(/\s+/).filter(Boolean), 'noopener', 'noreferrer'])].join(' ') : props.rel
  const classes = cx('fio-button', `fio-button--${variant}`, `fio-control--${size}`, className)
  const content = <>{loading ? <LoadingMark /> : leadingIcon && <span className="fio-icon" aria-hidden="true">{leadingIcon}</span>}{children}{trailingIcon && <span className="fio-icon" aria-hidden="true">{trailingIcon}</span>}</>
  if (href) return <a {...props} ref={ref} className={classes} href={unavailable ? undefined : href} rel={rel} role={unavailable ? 'link' : props.role} aria-disabled={unavailable || undefined} aria-busy={loading || undefined} tabIndex={unavailable ? -1 : props.tabIndex} onClick={unavailable ? event => event.preventDefault() : onClick}>{content}</a>
  return <button {...props} ref={ref} className={classes} type={type} disabled={unavailable} aria-busy={loading || undefined} onClick={onClick}>{content}</button>
})
