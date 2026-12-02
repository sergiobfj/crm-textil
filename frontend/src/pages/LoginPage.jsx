import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { AuthWeave } from '../components/auth/AuthWeave'
import fioLogo from '../assets/brand/fio-logo-principal.svg'

const MODE_URL = { login: '/login', recovery: '/login?modo=recuperar' }

function getMode() {
  return new URLSearchParams(window.location.search).get('modo') === 'recuperar'
    ? 'recovery'
    : 'login'
}

function whatsappLink() {
  const message = 'Olá! Vim pelo site do Fio (login) e quero saber mais sobre o sistema.'
  return `https://wa.me/5581995718479?text=${encodeURIComponent(message)}`
}

export function LoginPage() {
  const [mode, setMode] = useState(getMode)
  const [showNotice, setShowNotice] = useState(false)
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
    setMode(next)
    window.history.pushState(null, '', MODE_URL[next])
  }

  function handleSubmit(event) {
    event.preventDefault()
    // Piloto visual: não autentica, não envia e-mail e não consulta a existência da conta.
    setShowNotice(true)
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

            <button className="auth-submit" type="submit">
              {isRecovery ? 'Solicitar recuperação' : 'Entrar'}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          {showNotice && (
            <p className={`auth-notice${isRecovery ? ' auth-notice--unavailable' : ''}`} role="status">
              {isRecovery ? (
                'A recuperação de acesso ainda não está disponível. Procure o administrador da sua empresa.'
              ) : (
                <>
                  Estamos liberando o acesso à plataforma aos poucos.{' '}
                  <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">Fale com a gente no WhatsApp</a>{' '}
                  e avisamos você.
                </>
              )}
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
