import { cx } from './internal'

export function Badge({ children, tone = 'green', className, ...props }) {
  const semanticTone = ({ green: 'success', orange: 'warning', sand: 'warning' })[tone] || tone
  return <span {...props} className={cx('fio-badge', `fio-tone--${semanticTone}`, className)}>{children}</span>
}
