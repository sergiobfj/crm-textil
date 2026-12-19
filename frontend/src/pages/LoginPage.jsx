import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { AuthWeave } from '../components/auth/AuthWeave'
import { useAuth } from '../auth/AuthContext'
import { requestPasswordRecovery } from '../services/auth'
import fioLogo from '../assets/brand/fio-logo-principal.svg'

const MODE_URL = { login: '/login', recovery: '/login?modo=recuperar' }

function getMode() {
  return new URLSearchParams(window.location.search).get('modo') === 'recuperar'
    ? 'recovery'
    : 'login'
}

export function LoginPage() {
  const { login } = useAuth()
  const [mode, setMode] = useState(getMode)
  const [showNotice, setShowNotice] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const titleRef = useRef(null)
  const previousMode = useRef(mode)
  const isRecovery = mode === 'recovery'

  useEffect(() => {
    // Compatibilidade de URL, sem tratar a remoção visual como controle de segurança.
    const url = new URL(window.location.href)
    if (url.searchParams.get('modo') === 'cadastro') {
      url.searchParams.delete('modo')
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
    }

    function handlePopState() {
      setMode(getMode())
      setShowNotice(false)
      setError('')
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (previousMode.current !== mode) {
      titleRef.current?.focus()
      previousMode.current = mode
    }
  }, [mode])

  function changeMode(event, next) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    setShowNotice(false)
    setError('')
    setMode(next)
    window.history.pushState(null, '', MODE_URL[next])
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setShowNotice(false)
    setError('')

    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') || '').trim()

    if (isRecovery) {
      setIsSubmitting(true)
      try {
        // O backend responde igual exista ou não a conta.
        await requestPasswordRecovery(email)
        setShowNotice(true)
      } catch (submitError) {
        setError(submitError.message || 'Não foi possível solicitar a recuperação. Tente novamente.')
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    const password = String(form.get('password') || '')

    setIsSubmitting(true)
    try {
      await login(email, password)
      // A rota /login redireciona para a área autenticada ao perceber a sessão.
    } catch (submitError) {
      setError(submitError.message || 'Não foi possível entrar. Tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="auth-access" aria-labelledby="auth-title">
        <div className="auth-content">
          <a className="auth-brand" href="/" aria-label="Fio, página inicial">
            <img src={fioLogo} width="51" height="50" alt="Fio" />
          </a>

          <div className="auth-heading">
            <h1 id="auth-title" ref={titleRef} tabIndex={-1}>
              {isRecovery ? <>Recuperar<br />meu acesso.</> : 'Entrar no FIO.'}
            </h1>
            <p>
              {isRecovery
                ? 'Informe o e-mail que você usa para acessar sua empresa.'
                : 'Acesse com seu e-mail corporativo.'}
            </p>
          </div>

          <form className="auth-form" key={mode} onSubmit={handleSubmit} aria-labelledby="auth-title">
            <div className="auth-field">
              <label htmlFor="email">E-mail</label>
              <input id="email" name="email" type="email" autoComplete={isRecovery ? 'email' : 'username'} required />
            </div>

            {!isRecovery && <PasswordField />}

            <button className="auth-submit" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isRecovery
                ? isSubmitting ? 'Enviando…' : 'Solicitar recuperação'
                : isSubmitting ? 'Entrando…' : 'Entrar'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          {error && (
            <p className="auth-notice auth-notice--error" role="alert">
              {error}
            </p>
          )}

          {showNotice && (
            <p className="auth-notice" role="status">
              Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha. O link vale por tempo limitado e só pode ser usado uma vez.
            </p>
          )}

          <a
            className="auth-mode-link"
            href={MODE_URL[isRecovery ? 'login' : 'recovery']}
            onClick={(event) => changeMode(event, isRecovery ? 'login' : 'recovery')}
          >
            {isRecovery && <ArrowLeft size={16} aria-hidden="true" />}
            {isRecovery ? 'Voltar para entrar' : 'Recuperar meu acesso'}
          </a>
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

function PasswordField() {
  const [visible, setVisible] = useState(false)

  return (
    <div className="auth-field">
      <label htmlFor="password">Senha</label>
      <div className="auth-password">
        <input id="password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required />
        <button
          type="button"
          className="auth-password-toggle"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visible}
          aria-controls="password"
        >
          {visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}
