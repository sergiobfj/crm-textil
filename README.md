# 🧵 SECCO Têxtil API

[![Backend CI](https://github.com/sergiobfj/crm-textil/actions/workflows/backend-ci.yml/badge.svg)](https://github.com/sergiobfj/crm-textil/actions/workflows/backend-ci.yml)

 > Backend do **SECCO Têxtil**, um CRM para gestão de lojas e empresas do setor têxtil.

 Construído com **FastAPI + Supabase + PostgreSQL**, com autenticação e arquitetura **multi-tenant**, permitindo que diferentes empresas utilizem a mesma aplicação mantendo seus dados isolados.

---

 ## 🚀 Stack

 | Tecnologia | Uso |
| --- | --- |
| 🐍 Python | Linguagem |
| ⚡ FastAPI | API REST |
| 🚀 Uvicorn | Servidor |
| 🔐 Supabase Auth | Autenticação |
| 🐘 PostgreSQL | Banco de dados |
| 🛡️ RLS | Isolamento entre organizações |
| 📦 Pydantic | Validação e configurações |

---

 ## 📁 Estrutura

```
backend/
├── app/
│   ├── api/          # Rotas da API
│   ├── core/         # Configurações e segurança
│   ├── schemas/      # Schemas Pydantic
│   ├── services/     # Regras e integrações
│   └── main.py       # Inicialização da API
│
├── tests/            # Testes (pytest)
├── pyproject.toml    # Configuração do ruff
├── pytest.ini
├── requirements.txt
└── requirements-dev.txt
```

 O `.env` com as variáveis locais fica na raiz do repositório, fora de `backend/`.

---

 ## ⚙️ Configuração

 ### 1\. Criar ambiente virtual

 Use Python 3.12 (o mesmo do CI). Dentro da pasta `backend/`, no **Windows / PowerShell:**

```
py -3.12 -m venv venv
venv\Scripts\activate
```

 ### 2\. Instalar dependências

```
pip install -r requirements.txt
```

 Para desenvolver e rodar os testes, instale também as dependências de desenvolvimento:

```
pip install -r requirements-dev.txt
```

 ### 3\. Configurar `.env`

 Crie o arquivo `.env` na **raiz do repositório** (o `config.py` lê `../.env` a partir de `backend/`):

```
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CORS_ORIGINS=http://127.0.0.1:5174,http://localhost:5174
```

 `CORS_ORIGINS` aceita várias origens separadas por vírgula (detalhes em `docs/auth-integration/README.md`). Os testes não precisam do `.env`.

 > 🔒 **Nunca** envie a `SUPABASE_SERVICE_ROLE_KEY` para o frontend ou versionamento.

---

 ## ▶️ Executar

 Dentro da pasta `backend/`:

```
uvicorn app.main:app --reload
```

 API:

```
http://127.0.0.1:8000
```

 Swagger:

```
http://127.0.0.1:8000/docs
```

 OpenAPI:

```
http://127.0.0.1:8000/openapi.json
```

---

 ## 🧪 Testes

 Dentro da pasta `backend/`, com o venv ativo e o `requirements-dev.txt` instalado:

```
python -m pytest -q
```

 Os testes não acessam o Supabase nem precisam de `.env`.

 Como funciona:

 - As configurações e os clientes Supabase são criados sob demanda por `get_settings`, `get_supabase` (service role, ignora RLS) e `get_supabase_auth` (anon key), todos com `lru_cache`. Por isso `import app.main` funciona sem `.env`.
 - Rotas e dependências recebem esses objetos por `Depends(...)`. Services recebem o cliente como parâmetro.
 - O `tests/conftest.py` troca essas dependências por versões falsas com `app.dependency_overrides`: settings fictícias e clientes `MagicMock` (fixtures `fake_supabase` e `fake_supabase_auth`).
 - Código novo deve pedir settings e clientes por `Depends` ou por parâmetro, sem importar instâncias prontas. Chamadas diretas a `get_settings()` no meio do código escapam dos overrides dos testes.

---

 ## 🔍 Lint

 O backend usa o **ruff** (versão fixa no `requirements-dev.txt`, regras no `pyproject.toml`). Dentro de `backend/`:

```
ruff check
ruff check --fix
```

 O segundo comando corrige sozinho o que for possível, como a ordem dos imports.

 O workflow `.github/workflows/backend-ci.yml` roda `ruff check` e `pytest` a cada push e em PRs para a `main`, sem `.env`.

---

 ## 🔐 Autenticação

 A autenticação utiliza o **Supabase Auth**.

 O fluxo principal é:

```
Usuário
   │
   ▼
Supabase Auth
   │
   ▼
auth.users
   │
   ▼
profiles
   │
   └── organization_id
          │
          ▼
     organizations
```

 O primeiro usuário de uma organização é criado como:

```
owner
```

 Funcionários e outros usuários serão adicionados posteriormente através de um fluxo de convite.

---

 ## 🏢 Multi-tenant

 Cada usuário pertence a uma organização:

```
profiles.organization_id
        │
        ▼
organizations.id
```

 Os dados de uma organização não devem ser acessíveis por usuários de outra organização.

 Essa proteção será feita em duas camadas:

```
        JWT
         │
         ▼
    FastAPI
         │
         ▼
 organization_id
         │
         ▼
 PostgreSQL + RLS
```

 O `organization_id` **não deve ser confiado ao frontend**.

---

 ## 🗄️ Banco de dados

 Principais tabelas:

```
organizations
     │
     ├── profiles
     │
     └── parties

auth.users
     │
     └── profiles
```

 ### `organizations`

 Empresas/lojas cadastradas no sistema.

 ### `profiles`

 Dados dos usuários da aplicação.

```
id
organization_id
full_name
role
created_at
```

 ### `parties`

 Clientes, fornecedores e demais partes relacionadas à organização.

---

 ## ❤️ Health Check

 Verificar conexão com o banco:

```
GET /health/database
```

 Ou:

```
curl http://localhost:8000/health/database
```

 Resposta esperada:

```
{
  "status": "ok",
  "database": "connected"
}
```

---

 ## 🛠️ Status

 ### Autenticação

 - [x] Supabase Auth
- [x] `auth.users → profiles`
- [x] Cadastro do proprietário
- [x] Login
- [ ] Validação do usuário autenticado
- [ ] Multi-tenancy
- [ ] RLS
- [ ] Convite de funcionários
- [ ] Controle de permissões

 ### CRM

 - [ ] Clientes
- [ ] Fornecedores
- [ ] Produtos
- [ ] Pedidos
- [ ] Financeiro
- [ ] Relatórios

---

 ## 🔒 Segurança

 - `.env` não deve ser versionado.
- `SUPABASE_SERVICE_ROLE_KEY` deve permanecer somente no backend.
- O frontend não define `organization_id` do usuário.
- O frontend não define privilégios administrativos.
- Dados entre organizações devem ser protegidos por RLS.

---

 ## 📌 Desenvolvimento

 Projeto em desenvolvimento.

 A arquitetura prioriza:

 **segurança → multi-tenancy → autenticação → regras de negócio → endpoints do CRM.**

---

 \<p align="center"\> 🧵 \<strong\>SECCO Têxtil\</strong\>\<br\> \<sub\>CRM para gestão do setor têxtil\</sub\> \</p\>

 Esse formato fica bem mais adequado como **README principal do repositório**: visual, curto e suficiente para alguém clonar o projeto e entender rapidamente o que ele é e como executar.
