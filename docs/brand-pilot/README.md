# FIO

## Piloto de identidade e autenticação

Entrega consolidada na etapa 01.3, em 14/11/2026. A direção criativa **Entre linhas** está aprovada pelo produto e pelo orquestrador. A revisão técnica concluiu **APROVADO COM RESSALVAS**, sem regressões bloqueantes para o piloto visual. Esta entrega não autoriza a disponibilização pública do produto nem representa uma integração funcional de autenticação.

## Fundação oficial

- Fontes de referência: `pdf/FIO_Brand_Book.pdf` e `pdf/FIO_CRM_Design_System.pdf`, do pacote oficial `FIO_Entrega.zip`. A etapa 01 estabeleceu os fundamentos; a etapa 01.1 substituiu a composição inicial pela experiência atual e retirou o cadastro público.
- `frontend/src/styles/tokens.css` preserva a paleta institucional e acrescenta os tokens oficiais de status, interação, tipografia, espaçamento, raios e elevação. Os aliases legados `--font`, `--display`, `--radius`, `--shadow` e `--container` mantêm os valores anteriores para preservar os demais consumidores.
- O logotipo `frontend/src/assets/brand/fio-logo-principal.svg` é uma cópia integral do SVG oficial, com proporção 51:50 e área de proteção. SHA-256: `45b93072178fbf0378187ebeaa8d78d2f71c0435f66c415308f8600bd3d39760`.
- Inter variável e DM Serif Display Regular são servidas localmente em WOFF2, com aproximadamente 73 kB no total. As famílias `FIO Inter` e `FIO DM Serif Display` não alteram a tipografia legada da Landing. As duas licenças SIL OFL acompanham os arquivos em `frontend/src/assets/fonts/`.

Procedência das fontes: [Inter WOFF2](https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7.woff2), [DM Serif Display WOFF2](https://fonts.gstatic.com/s/dmserifdisplay/v17/-nFnOHM81r4j6k0gjAW3mujVU2B2G_Bx0g.woff2), [licença Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt) e [licença DM Serif Display](https://github.com/google/fonts/blob/main/ofl/dmserifdisplay/OFL.txt).

## Direção criativa aprovada

**Entre linhas.** Uma trama ampliada ocupa a região direita, com urdume e trama alternando os cruzamentos. Ink e Mint definem as duas direções; um fio Orange percorre a composição. Filetes internos evocam fibras. Inclinação, comprimentos diferentes e recortes nas bordas estabelecem a relação com o universo têxtil. O SVG em React é um grafismo autoral, não uma variação do logotipo.

À esquerda, o acesso fica centralizado em sua própria região, sem card ou discurso comercial. No tablet, o acesso ganha proporção. No mobile, a trama é reinterpretada numa faixa de 112 px. O grafismo é estático, sem gradiente, sombra ou asset fotográfico externo. `AuthWeave` contém 60 retângulos e 96 elementos SVG, sem filtros ou animação contínua.

Campos de 52 px e alvos de pelo menos 44 px favorecem uso diário e toque. O foco combina contorno Ink e acento Orange. Texto pequeno não depende do laranja para contraste. Os filetes usam transparências da paleta existente; não foram introduzidas novas cores institucionais.

A referência conceitual foi o princípio espacial descrito no briefing da Ploomes. A tentativa de observar seu login encontrou a verificação de segurança Cloudflare. Nenhum bloqueio foi contornado e nenhum asset foi copiado.

## Comportamento do piloto

- `/login`: somente e-mail, senha, mostrar/ocultar senha, Entrar e Recuperar meu acesso. O envio preserva o aviso de acesso ainda não integrado. Não autentica nem confirma um login fictício.
- `/login?modo=cadastro`: apresenta login desde a primeira renderização e remove `modo=cadastro` por `replaceState`, preservando os demais parâmetros e o fragmento. Não oferece formulário ou convite de cadastro.
- `/login?modo=recuperar`: e-mail, Solicitar recuperação e retorno ao login. Há validação nativa, foco no título ao mudar de experiência, histórico e reload. A submissão válida informa indisponibilidade e orienta procurar o administrador. Não há envio simulado ou real, consulta de conta ou transmissão de senha.
- A assinatura Criado por SECCO aponta para `https://seccolab.com.br`, com `noopener noreferrer` na abertura em nova aba.
- `auth.css` fica após os estilos legados em `main.jsx`. Todos os seletores do piloto estão sob `.login-page`; a Landing e os componentes compartilhados não foram migrados.

## Diretrizes permanentes

**Editorial:** todas as futuras implementações devem usar linguagem natural, direta e profissional, sem hífens, travessões ou sinais equivalentes para separar ideias. A regra vale para títulos, descrições, botões, tooltips, alertas, notificações, modais, erros, estados vazios e comunicação institucional. Preservar usos ortográficos como e-mail e boas-vindas e caracteres necessários em dados, telefones, URLs, nomes oficiais e identificadores. Revisar o texto em contexto, sem substituições automatizadas indiscriminadas. A regra foi aplicada à autenticação; a Landing permanece para uma rodada própria.

**Direção de arte:** personalidade é um requisito global. Dashboard, clientes, vendas, produção, estoque, financeiro, relatórios, configurações, administração, formulários, modais, estados vazios e Landing devem pertencer à mesma marca, com composições específicas para cada contexto. Consistência não exige telas idênticas. Interfaces operacionais priorizam densidade e clareza; páginas de marca podem ampliar a expressão editorial. Preservar a identidade oficial, a relação com o produto e a função de cada elemento. Evitar decoração sem propósito e soluções genéricas. Nenhuma dessas telas futuras foi implementada.

## Pendências da auditoria

| Pendência | Situação e condição para evolução |
| --- | --- |
| Cadastro público no backend | `POST /auth/register` permanece sem autenticação no código e cria organização e perfil `owner`. Bloquear o cadastro público no servidor e verificar as configurações do provedor antes da disponibilização pública. Ocultar o formulário não constitui controle de segurança. |
| Provisionamento por organização | Implementar criação controlada de organizações, usuários, convites, vínculos e permissões em módulos administrativos futuros. Não implementado neste piloto. |
| Recuperação segura de acesso | Integrar à autenticação com tokens temporários, links de uso único, expiração, proteção contra abuso e respostas que não revelem a existência de uma conta. Nunca enviar senha atual ou senhas em texto puro. |
| Vulnerabilidades de dependências | A auditoria identificou severidade alta em `vite@8.3.0` e `source-map-js@1.2.1`, este via Vite/PostCSS. O uso atual é de desenvolvimento/build, embora as ferramentas estejam em `dependencies`. Não foi identificado uso no bundle estático. Atualização controlada e revalidação devem preceder a exposição dos serviços afetados; não servir produção pelo servidor de desenvolvimento. Nenhuma atualização ou `audit fix` nesta entrega. |
| Política de parâmetros de URL | A entrada legada preserva parâmetros adicionais, mas alternar login/recuperação substitui a URL e descarta parâmetros e fragmento. Definir uma política para contexto de organização e retorno antes da integração real. |
| Favicon | `/favicon.ico` retorna 404 e gera mensagem preexistente no console. Providenciar asset adequado numa rodada autorizada. |
| CTAs legados da Landing | `SIGNUP_HREF` e CTAs continuam apontando para `/login?modo=cadastro`. Hoje convergem para login. Alinhar destino, comentário e comunicação comercial numa rodada própria, sem reformular a Landing nesta entrega. |

Melhorias não bloqueantes: ampliar o uso dos tokens numéricos existentes, criar verificações reproduzíveis no repositório e validar navegadores e tecnologias assistivas adicionais. Nenhuma dessas pendências foi implementada durante a consolidação.

## Evidências selecionadas

As 11 capturas versionadas foram inspecionadas e apresentam campos vazios, sem e-mails reais, credenciais ou dados pessoais. Foram mantidos os cinco tamanhos de login e recuperação e uma captura de foco. Capturas históricas, duplicadas da Landing ou com formulários preenchidos permanecem locais, ignoradas pelo Git. Nenhum arquivo anterior foi apagado para essa curadoria.

| Dimensão | Login | Recuperação |
| --- | --- | --- |
| 1920 × 1080 | [PNG](evidence/01.1/login-1920x1080.png) | [PNG](evidence/01.1/recovery-1920x1080.png) |
| 1440 × 900 | [PNG](evidence/01.1/login-1440x900.png) | [PNG](evidence/01.1/recovery-1440x900.png) |
| 1280 × 800 | [PNG](evidence/01.1/login-1280x800.png) | [PNG](evidence/01.1/recovery-1280x800.png) |
| 768 × 1024 | [PNG](evidence/01.1/login-768x1024.png) | [PNG](evidence/01.1/recovery-768x1024.png) |
| 390 × 844 | [PNG](evidence/01.1/login-390x844.png) | [PNG](evidence/01.1/recovery-390x844.png) |

Captura adicional: [foco na recuperação](evidence/01.1/recovery-focus-390x844.png). Dados preservados: [baseline da etapa 01](evidence/baseline.json) e [validação da etapa 01.1](evidence/01.1/validation.json). Os JSONs contêm metadados de teste e verificações, sem valores de credenciais. Scripts temporários e montagens de revisão não fazem parte da entrega.

## Validação e consolidação

- Baseline da etapa 01: Git inicialmente limpo, `npm ci` e build com código 0. A consolidação reutilizou as dependências instaladas, sem reinstalação ou alteração de lockfile.
- Etapa 01.1: dez cenários sem overflow e 37 verificações de comportamento. Reflow adicional em 320, 700, 701 e 1024 px; controles com pelo menos 44 px de altura. Validação nativa, senha, URLs, foco, Tab, Shift+Tab, Space, retorno, histórico, reload, assinatura e preferência por movimento reduzido verificados. Nenhuma solicitação à API ou envio de e-mail.
- Axe 4.10.3, WCAG 2 A/AA, 2.1 AA, 2.2 AA e best practices: zero violações nos dez cenários. O título editorial exigiu conferência manual por sobreposição de elementos; contraste Ink sobre Cream de 9,99:1, sem obstrução visual do texto. Não houve supressão de regra. Sem novos erros JavaScript.
- Landing comparada ao baseline: igualdade integral em 1440 e 375 px. Em 900 px, diferença de um único pixel de rasterização, com dimensões e layout preservados. Os hashes, a quantidade de pixels diferentes e as verificações dos links estão no JSON da etapa 01.1.
- Build final da etapa 01.3: `npm run build`, código 0, Vite 8.3.0, 1880 módulos, aproximadamente 1,04 s. CSS 29,36 kB, JS 257,30 kB e fontes 24,74/48,25 kB. O design e os arquivos de aplicação aprovados permaneceram inalterados durante a consolidação.
- `.gitignore`: dependências Node, caches Vite e cobertura protegidos; builds e caches gerais mantidos. Regras `lib/` e `lib64/` restritas à raiz, preservando diretórios legítimos de código aninhados. Proteções de ambientes virtuais e credenciais mantidas. Verificação por `git check-ignore` com casos positivos e negativos.
- Escopo do commit: `.gitignore`, aplicação aprovada, SVG oficial, fontes e licenças, este documento, 11 PNGs e dois JSONs selecionados. Staging explícito e revisão integral do conteúdo. Backend, Landing, banco, dependências e lockfile fora do commit. Sem push ou deploy.

A validação visual e funcional existente foi feita em Chrome no Windows. Safari, Firefox, aparelho real, teclado virtual real e leitor de tela permanecem pendentes. A aprovação do piloto não equivale a uma certificação integral WCAG ou a uma autorização de produção.
