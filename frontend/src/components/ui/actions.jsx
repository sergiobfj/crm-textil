import { forwardRef } from 'react'
import { Button } from './button-control'
import { cx } from './internal'

export const IconButton = forwardRef(function IconButton({ label, children, className, variant = 'ghost', loading = false, ...props }, ref) {
  return <Button {...props} ref={ref} variant={variant} loading={loading} className={cx('fio-icon-button', className)} aria-label={label}>{!loading && <span className="fio-icon" aria-hidden="true">{children}</span>}</Button>
})

export function ButtonGroup({ children, label, className, ...props }) {
  return <div {...props} role="group" aria-label={label} className={cx('fio-button-group', className)}>{children}</div>
}
