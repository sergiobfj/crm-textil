// Legacy compatibility for existing pages. New screens import the UI Kit barrel.
export function Badge({ children, tone = 'green' }) {
  return <span className={`badge badge--${tone}`}>{children}</span>
}
