// Legacy compatibility for existing pages. New screens import the UI Kit barrel.
export function Button({ children, variant = 'primary', className = '', href, ...props }) {
  const classes = `button button--${variant} ${className}`.trim()
  if (href) return <a className={classes} href={href} {...props}>{children}</a>
  return <button className={classes} {...props}>{children}</button>
}
