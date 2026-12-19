# Clientes e fornecedores por organização

## Contexto e decisão

O README e o monitor de disponibilidade já usam parties. Uma tabela com dois indicadores permite acumular papéis e manter uma única referência para relações futuras. Tabelas separadas duplicariam contato e documento e exigiriam sincronização. Nas próximas FKs entre entidades de organizações, incluir a organização na integridade referencial.

A migration 20261218074046 exige organizations.id e profiles.id em UUID, um perfil por usuário de Auth e profiles.organization_id e role confiáveis. O repositório não versiona essa base. O bootstrap dos testes representa apenas esse contrato e é exclusivo para PostgreSQL descartável.

Nome e ao menos um papel são obrigatórios. Documento opcional em formato canônico, sem pontuação, com letras maiúsculas quando aplicável. A validação é estrutural, sem cálculo dos dígitos. A unicidade por organização aceita vários valores nulos. Telefone, cidade e observações são opcionais. Crédito decimal de zero até 999999999999,99 com no máximo duas casas. O banco gera UUID e datas e atualiza updated_at. O índice por organização, nome e ID atende a listagem.

## API e segurança

GET /parties aceita limit de 1 a 100 e offset. POST /parties recebe por exemplo `{"name":"Exemplo","is_customer":true,"is_supplier":true}` e responde 201. Consulte /docs. A API valida Bearer no Auth e consulta o perfil com o mesmo token. Rejeita organização no corpo. Apenas owner aparece no provisionamento atual, por isso outros papéis ficam sem acesso até definição explícita.

A política FOR ALL limita SELECT, UPDATE e DELETE via USING e INSERT e UPDATE via WITH CHECK. As permissões de coluna impedem alterar a organização. O papel anon pode consultar apenas a coluna id para HEAD do monitor, sem política que libere linhas. A migration ativa RLS em profiles, restringe a leitura autenticada ao próprio perfil e revoga escrita direta dos clientes. Validar impacto em consumidores externos de profiles antes de aplicar.

## Homologação e reversão

1. Confirmar com o responsável o identificador do projeto FIO de homologação e conferir o vínculo da CLI. Nunca executar em produção. Guardar backup e registrar grants, políticas, funções que escrevem perfis e estado anterior de RLS.
2. Executar no editor SQL apenas as consultas abaixo. Conferir chaves, tipos, papéis, políticas e privilégios herdados. Se parties existir, interromper e preparar migration incremental após inventário. A criação deliberadamente falha nesse caso.

```sql
select to_regclass('public.parties');
select table_name, column_name, data_type from information_schema.columns
where table_schema='public' and table_name in ('profiles','organizations','parties');
select * from pg_policies where schemaname='public' and tablename in ('profiles','parties');
select distinct role from public.profiles;
```

3. Na raiz, executar `supabase migration list --linked` e `supabase db push --linked --dry-run`. Parar se houver divergências ou outras migrations pendentes. Com autorização expressa para o ambiente confirmado, executar `supabase db push --linked` e repetir a listagem.
4. Com duas sessões de teste de organizações distintas, validar cadastro e leitura em /docs, rejeição de organização forjada, conflito de documento na mesma organização, isolamento pela Data API e GET /health/database. Conferir registro e leitura do perfil.
5. Para reverter, suspender escritas, retornar a versão anterior da API e manter o isolamento. Exportar os registros e verificar dependências. Em migration corretiva revisada, retirar grants de parties, preservar dados em schema privado e restaurar políticas e privilégios anteriores de profiles apenas após confirmar que são seguros. Nunca usar DROP CASCADE.

## Evidências e checklist da PR

Na pasta backend executar `python -m pytest -q`. Em PostgreSQL vazio e descartável, na pasta supabase, usar uma conexão local configurada para esse banco e executar o comando abaixo. O bootstrap inicia a transação e o último arquivo reverte tudo.

```sh
psql -X -v ON_ERROR_STOP=1 -f tests/bootstrap.sql -f migrations/20261218074046_parties_organization_rls.sql -f tests/parties.sql
```

* [x] Modelo, FK obrigatória, migration e políticas validados localmente em PostgreSQL 17.5 e em Docker com postgres:17 via psql. Dois proprietários, terceiro perfil sem permissão e papel anon. Operações de usuário sob RLS.
* [x] 15 testes pytest passaram localmente e em Docker com Python 3.12.10, incluindo Swagger, cadastro, erros e isolamento com transporte HTTP simulado.
* [x] Ruff e formatação dos arquivos Python alterados e git diff --check passaram. Revisão sem credenciais ou depuração adicionadas.
* [ ] Conferir esquema real, aplicar em homologação e validar integração completa. Nenhum projeto FIO identificado na conexão disponível.
* [ ] Confirmar CI remoto com PostgreSQL e pytest.
* [ ] Vincular PR ao card, obter revisão humana e fazer merge após aprovação.

Ruff no backend completo apontou 13 ocorrências e cinco arquivos com formatação pendente fora das mudanças. TestClient emitiu aviso de depreciação do transporte httpx.
