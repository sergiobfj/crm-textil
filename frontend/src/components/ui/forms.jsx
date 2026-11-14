import { cloneElement, forwardRef, useId, useImperativeHandle, useRef, useState } from 'react'
import { Eye, EyeOff, Search, X } from 'lucide-react'
import { IconButton } from './actions'
import { cx, useControllable } from './internal'

export function FormField({ label, hint, error, success, required, children, className, id }) {
  const generatedId = useId()
  const controlId = id || children.props.id || generatedId
  const message = error || success || hint
  const messageId = `${controlId}-message`
  const isRequired = required || children.props.required
  const describedBy = [children.props['aria-describedby'], message && messageId].filter(Boolean).join(' ') || undefined
  return <div className={cx('fio-field', className)}>
    <label className="fio-label" htmlFor={controlId}>{label}{isRequired && <span className="fio-required" aria-hidden="true"> *</span>}</label>
    {cloneElement(children, { id: controlId, required: isRequired, 'aria-describedby': describedBy, 'aria-invalid': error ? true : children.props['aria-invalid'], status: error ? 'error' : success ? 'success' : children.props.status })}
    {message && <span id={messageId} className={cx('fio-field-message', error && 'fio-text-danger', success && 'fio-text-success')} role={error ? 'alert' : undefined}>{message}</span>}
  </div>
}

export const Input = forwardRef(function Input({ className, status, ...props }, ref) {
  return <input {...props} ref={ref} className={cx('fio-input', status && `fio-input--${status}`, className)} />
})
export const Textarea = forwardRef(function Textarea({ className, status, ...props }, ref) {
  return <textarea {...props} ref={ref} className={cx('fio-input', 'fio-textarea', status && `fio-input--${status}`, className)} />
})
export const Select = forwardRef(function Select({ options = [], placeholder, children, className, status, ...props }, ref) {
  return <select {...props} ref={ref} className={cx('fio-input', 'fio-select', status && `fio-input--${status}`, className)}>
    {placeholder && <option value="" disabled>{placeholder}</option>}
    {children || options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
  </select>
})
export const PasswordInput = forwardRef(function PasswordInput({ id, className, disabled, ...props }, ref) {
  const generatedId = useId()
  const controlId = id || generatedId
  const [visible, setVisible] = useState(false)
  return <div className={cx('fio-input-wrap', className)}><Input {...props} ref={ref} id={controlId} disabled={disabled} type={visible ? 'text' : 'password'} className="fio-input-with-action" />
    <IconButton className="fio-input-action" disabled={disabled} label={visible ? 'Ocultar senha' : 'Mostrar senha'} aria-controls={controlId} aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</IconButton>
  </div>
})
export const SearchInput = forwardRef(function SearchInput({ value, defaultValue = '', onValueChange, onChange, className, disabled, ...props }, ref) {
  const [query, setQuery] = useControllable(value, defaultValue, onValueChange)
  const inputRef = useRef(null)
  useImperativeHandle(ref, () => inputRef.current)
  return <div className={cx('fio-input-wrap', className)}><Search className="fio-search-icon" aria-hidden="true" />
    <Input {...props} type="search" ref={inputRef} disabled={disabled} value={query} className="fio-search-input" onChange={event => { setQuery(event.target.value); onChange?.(event) }} />
    {query && <IconButton className="fio-input-action" disabled={disabled} label="Limpar busca" onClick={() => { setQuery(''); inputRef.current?.focus() }}><X /></IconButton>}
  </div>
})

const Choice = forwardRef(function Choice({ kind, label, hint, className, id, ...props }, ref) {
  const generatedId = useId()
  const controlId = id || generatedId
  const hintId = hint ? `${controlId}-hint` : undefined
  return <label className={cx('fio-choice', `fio-choice--${kind}`, className)} htmlFor={controlId}>
    <input {...props} ref={ref} id={controlId} type={kind === 'radio' ? 'radio' : 'checkbox'} role={kind === 'switch' ? 'switch' : undefined} aria-labelledby={props['aria-labelledby'] || `${controlId}-label`} aria-describedby={[props['aria-describedby'], hintId].filter(Boolean).join(' ') || undefined} />
    <span><span className="fio-choice-label" id={`${controlId}-label`}>{label}</span>{hint && <span className="fio-choice-hint" id={hintId}>{hint}</span>}</span>
  </label>
})
export const Checkbox = forwardRef((props, ref) => <Choice {...props} ref={ref} kind="checkbox" />)
export const Radio = forwardRef((props, ref) => <Choice {...props} ref={ref} kind="radio" />)
export const Switch = forwardRef((props, ref) => <Choice {...props} ref={ref} kind="switch" />)
