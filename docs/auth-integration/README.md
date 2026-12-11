# Integração do frontend com a API

Este documento registra a primeira integração funcional entre o frontend e o backend FastAPI. O escopo atual é autenticação. Os dados de gestão do dashboard continuam fictícios.

## Fluxo implementado

1. O usuário envia e-mail e senha em `/login`.
2. O frontend chama `POST /api/auth/login`, encaminhado pelo proxy do Vite para `POST /auth/login`.
3. A resposta traz `user` e `session.access_token`.
4. O token e os dados básicos do usuário ficam em `sessionStorage`, na chave `fio-auth-session`.
5. O frontend chama `GET /api/auth/me` para obter nome completo, papel e organização.
6. A rota `/login` redireciona para `/dashboard` em desenvolvimento. A rota `/dashboard` exige sessão válida.
7. O dashboard verifica `GET /health` ao abrir e mostra o estado da conexão.
8. O menu da conta no dashboard exibe organização, e-mail e a ação Sair. Sair limpa a sessão local.

Ao recarregar a página, a sessão guardada é validada novamente em `/auth/me`. Tokens inválidos ou expirados (401) e perfis ausentes (403) encerram a sessão local. Qualquer outra chamada autenticada que receba 401 também limpa a sessão e redireciona para `/login`.

## Arquivos principais

| Arquivo | Responsabilidade |
| --- | --- |
| `frontend/vite.config.js` | Proxy de `/api` para o FastAPI local |
| `frontend/src/services/api.js` | Cliente HTTP, tratamento de erros e Bearer token |
| `frontend/src/services/auth.js` | Login, leitura, gravação e remoção da sessão |
| `frontend/src/services/health.js` | Verificação de disponibilidade da API |
| `frontend/src/auth/AuthContext.jsx` | Estado de sessão, validação inicial, login, logout e tratamento de 401 |
| `frontend/src/pages/LoginPage.jsx` | Formulário conectado, estados de envio e erro |
| `frontend/src/pages/DashboardPage.jsx` | Rota protegida e dados reais da sessão no cabeçalho |
| `frontend/src/App.jsx` | Proteção de rotas e redirecionamentos |

## Execução local

Backend:

```powershell
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Frontend:

```powershell
cd frontend
npm run dev -- --host 127.0.0.1 --port 5174
```

Acesse `http://127.0.0.1:5174/login`.

O proxy usa `http://127.0.0.1:8000` por padrão. Para outro alvo local, defina `VITE_API_PROXY_TARGET` ao iniciar o Vite.

O frontend lê `VITE_API_URL` de `frontend/.env`. Neste repositório local, a variável aponta direto para `http://127.0.0.1:8000`. Sem essa variável, o cliente usa `/api` e o proxy do Vite. Como a chamada direta sai de uma origem diferente, o backend precisa liberar a origem em `CORS_ORIGINS`.

No `.env` da raiz, usado pelo backend:

```
CORS_ORIGINS=http://127.0.0.1:5174,http://localhost:5174
```

A lista é separada por vírgulas. Sem origens configuradas, o middleware não libera nenhuma origem externa.

## Limitações conhecidas

- **Sessão apenas na aba:** o `sessionStorage` some ao fechar a aba. Não há renovação de token no frontend, porque o backend não expõe endpoint de refresh. Tokens expirados encerram a sessão.
- **Recuperação de acesso:** o backend não possui endpoint. O formulário continua exibindo o aviso de indisponibilidade.
- **Cadastro de proprietário:** `POST /auth/register` existe no backend, mas ainda não tem tela conectada.
- **Dashboard:** continua demonstrativo, restrito a desenvolvimento e com dados em `localStorage`. Apenas a identidade exibida no cabeçalho vem da sessão.
- **Produção:** o dashboard não é incluído no build. Em produção, o login guarda a sessão e retorna para a Landing, pois ainda não existe área autenticada publicada.
- **CORS:** configurado no FastAPI por `CORSMiddleware`, lendo `CORS_ORIGINS` do `.env`. Origens não listadas não recebem cabeçalhos de liberação. Requisições usam Bearer token, sem cookies, por isso `allow_credentials` fica desativado.
- **Logout:** limpa o token no navegador. Não revoga a sessão no Supabase, pois o backend não expõe endpoint de logout.
