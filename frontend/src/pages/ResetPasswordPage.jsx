import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { AuthWeave } from '../components/auth/AuthWeave'
import { resetPassword } from '../services/auth'
import fioLogo from '../assets/brand/fio-logo-principal.svg'

const MIN_LENGTH = 8
const RECOVERY_URL = '/login?modo=recuperar'

// O Supabase devolve o token no fragmento (#), que nunca é enviado a servidores.
// Link expirado ou já usado volta com error_code no fragmento ou na query.
function readRecoveryLink() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const query = new URLSearchParams(window.location.search)
  const failed = hash.get('error_code') || hash.get('error') || query.get('error_code') || query.get('error')
  const token = hash.get('access_token')

  if (failed || !token || hash.get('type') !== 'recovery') return { token: null }
  return { token }
}

export function ResetPasswordPage() {
  // O token fica só em memória enquanto a página está aberta.
  const [token, setToken] = useState(() => readRecoveryLink().token)
  const [status, setStatus] = useState(token ? 'ready' : 'invalid')
  const [error, setError] = useState('')
  const titleRef = useRef(null)

  useEffect(() => {
    // Remove o token da barra de endereço e do histórico.
    if (window.location.hash || window.location.search) {
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])

  useEffect(() => {
    if (status === 'done' || status === 'invalid') titleRef.current?.focus()
  }, [status])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const form = new FormData(event.currentTarget)
    const password = String(form.get('password') || '')
    const confirmation = String(form.get('confirmation') || '')

    if (password !== confirmation) {
      setError('As senhas não coincidem.')
      return
    }

    setStatus('submitting')
    try {
      await resetPassword(token, password)
      setToken(null)
      setStatus('done')
    } catch (submitError) {
      if (submitError.status === 400 || submitError.status === 401) {
        setToken(null)
        setStatus('invalid')
        return
      }
      setError(submitError.message || 'Não foi possível redefinir a senha. Tente novamente.')
      setStatus('ready')
    }
  }

  const isSubmitting = status === 'submitting'
  const showForm = status === 'ready' || isSubmitting

  return (
    <main className="login-page">
      <section className="auth-access" aria-labelledby="auth-title">
        <div className="auth-content">
          <a className="auth-brand" href="/" aria-label="Fio, página inicial">
            <img src={fioLogo} width="51" height="50" alt="Fio" />
          </a>

          <div className="auth-heading">
            <h1 id="auth-title" ref={titleRef} tabIndex={-1}>
              {status === 'done' ? <>Senha<br />redefinida.</> : <>Definir<br />nova senha.</>}
            </h1>
            <p>
              {status === 'invalid' && 'Este link é inválido, expirou ou já foi usado.'}
              {showForm && `Escolha uma senha com pelo menos ${MIN_LENGTH} caracteres.`}
              {status === 'done' && 'Use a nova senha para entrar no FIO.'}
            </p>
          </div>

          {showForm && (
            <form className="auth-form" onSubmit={handleSubmit} aria-labelledby="auth-title">
              <NewPasswordField id="password" label="Nova senha" />
              <NewPasswordField id="confirmation" label="Confirmar nova senha" />

              <button className="auth-submit" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
                {isSubmitting ? 'Salvando…' : 'Salvar nova senha'}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </form>
          )}

          {error && (
            <p className="auth-notice auth-notice--error" role="alert">
              {error}
            </p>
          )}

          {status === 'invalid' && (
            <p className="auth-notice auth-notice--error" role="alert">
              Por segurança, cada link vale por tempo limitado e só pode ser usado uma vez. Solicite um novo link.
            </p>
          )}

          {status === 'done' && (
            <p className="auth-notice" role="status">
              Senha alterada. Por segurança, as sessões abertas foram encerradas.
            </p>
          )}

          {status === 'invalid' ? (
            <a className="auth-mode-link" href={RECOVERY_URL}>
              Solicitar novo link
            </a>
          ) : (
            <a className="auth-mode-link" href="/login">
              {status !== 'done' && <ArrowLeft size={16} aria-hidden="true" />}
              {status === 'done' ? 'Entrar no FIO' : 'Voltar para entrar'}
            </a>
          )}
        </div>

        <div className="auth-credit">
          <a href="https://seccolab.com.br" target="_blank" rel="noopener noreferrer">
            Criado por <span>SECCO</span>
          </a>
        </div>
      </section>

      <aside className="auth-expression" aria-label="Entre linhas, expressão visual do FIO">
        <h2><span>Entre</span><span>linhas.</span></h2>
        <AuthWeave />
      </aside>
    </main>
  )
}

function NewPasswordField({ id, label }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          minLength={MIN_LENGTH}
          maxLength={72}
          required
        />
        <button
          type="button"
          className="auth-password-toggle"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? `Ocultar ${label.toLowerCase()}` : `Mostrar ${label.toLowerCase()}`}
          aria-pressed={visible}
          aria-controls={id}
        >
          {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}
