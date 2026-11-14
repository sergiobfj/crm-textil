# FIO UI Kit

Biblioteca de apresentação para futuras interfaces do FIO. Base: autenticação aprovada em `7c2e91c`, Brand Book e FIO CRM Design System, especialmente Foundations, Components, Shell, Dashboard, Kanban, Ficha, Nova Remessa e States, páginas 1 a 8. Não implementa módulos de negócio.

## Utilização

```jsx
import { useState } from 'react'
import { Button, FormField, Input, PageHeader, Alert } from '../../components/ui'

export function ReferenceForm() {
  const [reference, setReference] = useState('')
  const [reviewed, setReviewed] = useState(false)
  return <form onSubmit={event => {
    event.preventDefault()
    setReviewed(true)
  }}>
    <PageHeader title="Referência" />
    <FormField label="Código" required hint="Identificador usado pela empresa.">
      <Input value={reference} onChange={event => setReference(event.target.value)} />
    </FormField>
    <Button type="submit">Validar exemplo</Button>
    {reviewed && <Alert title="Validação local">Nenhum dado foi enviado.</Alert>}
  </form>
}
```

O caminho acima parte de uma página em `src/features/exemplo/`. Em `src/pages/`, usar `../components/ui`. Importar sempre pelo barrel, que carrega `ui.css`. Os arquivos legados Button e Badge continuam aceitando importação direta para preservar a Landing. Não usar importação direta em novas telas.

`main.jsx` carrega `tokens.css` e `fonts.css`. O barrel também importa `fonts.css`, com deduplicação pelo Vite. As fontes não dependem de `auth.css` e não há carregamento remoto. A biblioteca não impõe roteador, gerenciador de estado, serviço ou política de autorização.

## Organização

| Local | Responsabilidade |
| --- | --- |
| `src/styles/tokens.css` | Paleta, semântica, escala tipográfica, espaçamentos, geometria, foco, movimento e camadas |
| `src/styles/ui.css` | Estilos operacionais isolados pelo prefixo `fio-` |
| `src/components/ui/index.js` | API pública dos 37 componentes |
| `button-control.jsx`, `badge-status.jsx`, `actions.jsx` | Controles oficiais exportados pelo barrel |
| `Button.jsx`, `Badge.jsx` | Adaptadores legados com classes antigas, sem dependência dos controles oficiais |
| `src/styles/fonts.css` | Fontes compartilhadas, com as declarações antes presentes em auth.css |
| `forms.jsx`, `navigation.jsx`, `data-display.jsx` | Controles, orientação e informação |
| `feedback.jsx`, `layout.jsx` | Feedback, sobreposições e estruturas operacionais |
| `internal.jsx` | Utilidades privadas. Não importar em telas |
| `src/features/design-system/` | Registro de APIs, demonstrações e seis composições |
| `src/pages/DesignSystemPage.jsx`, `styles/design-system.css` | Catálogo exclusivo de desenvolvimento |

## Componentes e contratos

O catálogo documenta propósito, estados, JSX copiável, propriedades e orientação de cada componente. A cópia inclui os imports de componentes e ícones usados no trecho. Estado, dados e callbacks nomeados no exemplo devem ser fornecidos pelo consumidor. Os controles aceitam propriedades nativas, `className` e `ref` quando pertinente. Estado controlado não pode alternar para não controlado durante a montagem.

| Grupo | Componentes |
| --- | --- |
| Ações | Button, IconButton, ButtonGroup |
| Formulários | FormField, Input, PasswordInput, Textarea, Select, Checkbox, Radio, Switch, SearchInput |
| Navegação | Sidebar, Topbar, Breadcrumb, Tabs, DropdownMenu, Pagination |
| Dados | Badge, Avatar, Card, MetricCard, Table, Tooltip, Divider |
| Feedback | Alert, Toast, Modal, ConfirmDialog, EmptyState, Skeleton, Spinner |
| Operacionais | FilterBar, PageHeader, KanbanColumn, KanbanCard, AppShell |

- Button: `variant="primary|secondary|ghost|danger"`, `size="sm|md|lg"`, `loading`, `disabled`, `href`, ícones opcionais. Padrão `type="button"`. Loading desabilita a ação sem alterar o rótulo. Links desabilitados perdem href e foco; `target="_blank"` acrescenta `noopener noreferrer`, preservando outros valores de rel. IconButton exige `label`.
- FormField: único controle da biblioteca como filho. Associa label, id, hint/error/success, required e ARIA. Não valida dados. Checkbox, Radio e Switch têm seus próprios labels. Grupos de Radio exigem `fieldset`, `legend` e mesmo `name`.
- SearchInput: `onValueChange(string)` cobre digitação e limpeza. `onChange(event)` cobre somente digitação nativa. A limpeza devolve foco ao campo. PasswordInput gerencia apenas a visibilidade, nunca armazenamento ou envio.
- Tabs: IDs estáveis; `value/defaultValue` e `onValueChange(id | null)`. Ao remover/desabilitar a seleção, recupera o primeiro ID habilitado. O estado não controlado é reparado; no controlado, a recuperação é apresentada imediatamente e notificada uma vez por par inválido/recuperado, sem depender da aceitação do pai. Sem opções habilitadas, não há seleção ou ponto de Tab e a notificação é null. Lista vazia não renderiza tablist sem filhos. Setas, Home e End ignoram opções desabilitadas. Recupera foco quando a remoção da aba focada o deixa no body, sem roubar foco externo. Painéis ocultos preservam estado se seu conteúdo continuar montado.
- DropdownMenu: `items` com id, label, onSelect, disabled, danger, icon ou separator. Trigger customizado deve encaminhar ref e props ARIA. Menus são ações, não seletores de formulário.
- Table: caption obrigatório, columns com key/header/render/align, rows, rowKey. Região horizontal rolável com nome, loading e vazio. Não ordena, busca ou seleciona registros implicitamente.
- Modal: controlado por open/onClose. `dialog` nativo em portal, título obrigatório, descrição e footer opcionais. Escape e clique no fundo externo chamam onClose; `dismissible={false}` bloqueia essas saídas. Usar initialFocusRef quando necessário. Uma sessão aberta possui um único ciclo de fechamento e retorno de foco. Desmontar um modal já fechado não move foco; desmontar um modal aberto encerra a sessão. O efeito de layout suporta StrictMode e mantém a referência DOM no cleanup. ConfirmDialog foca Cancelar e delega a confirmação ao consumidor; não fecha automaticamente.
- Toast: open/onDismiss, duration em ms, 0 mantém aberto. Pausa em hover/foco e concede o período completo ao retomar. Usar uma única saída de notificações por página; a biblioteca não implementa fila ou provider global. Informação essencial deve permanecer no contexto. Skeleton é decorativo; o agrupamento fornece um anúncio de carregamento. Spinner já possui nome e role=status.
- Sidebar e AppShell não impõem rotas. Sidebar aceita href ou onSelect(id). AppShell adapta a navegação à largura observada do próprio contêiner. `embedded` evita main e landmark complementar aninhados em prévias. Sidebar isolada em uma prévia também aceita embedded. PageHeader, Card, Topbar e KanbanCard aceitam headingAs para hierarquia correta.
- KanbanCard/Column não implementam arraste, transição de produção ou contagem automática. KanbanColumn reconhece ausência, arrays vazios, booleanos, texto vazio e fragmentos vazios; o número zero continua sendo conteúdo. Elementos de componentes que internamente retornam null não podem ser inspecionados antes do render. A prop tone aceita neutral, info, accent, success, warning e danger para uma linha superior discreta. Accent usa Orange como apoio; o título continua identificando a etapa independentemente da cor. FilterBar apenas organiza controles e callbacks.

## Fundamentos e decisões

- Tokens existentes e aliases foram preservados. Novos tokens centralizam tamanhos de controle, pesos, foco, sidebar, topbar, breakpoint, ícones, movimento e camadas. Breakpoint de 800 px é lido do token pelo ResizeObserver do shell, incluindo prévias embutidas. Não há breakpoint JS duplicado.
- Proporções oficiais: sidebar 224/64 px, topbar 64 px, conteúdo 24 px, controles 36 px, textarea mínima de 96 px, grid de 8 px com incrementos auxiliares de 4 px. Alvos em dispositivos de toque sobem para 44 px; campos passam a 16 px para evitar zoom automático de leitura em navegadores móveis. Raios 6 px nos controles, 8 px nos cards e 12 px nos diálogos.
- Inter nas operações; DM Serif Display apenas na apresentação editorial do catálogo. Ícones Lucide existentes com traço 1,5 px, sem dependência nova. Sombras somente em sobreposições.
- Adaptações de acessibilidade: borda Muted em controles no lugar de Line, pois Line não atinge 3:1 sobre branco. Foco Ink de 2 px com afastamento de 3 px e borda Orange complementar. Orange sobre branco mede aproximadamente 2,90:1, insuficiente como indicação exclusiva. Texto pequeno em Cream usa Ink; Muted/Cream mede aproximadamente 4,15:1. A paleta institucional não foi alterada.
- Movimento reduzido desativa rotação e pulsação. Transições de interação são discretas e não comunicam estado sozinhas.
- Todos os seletores novos são `fio-`. Os adaptadores legados em Button.jsx e Badge.jsx mantêm exclusivamente suas classes anteriores; controles oficiais não recebem `.button` ou `.badge`. A coexistência é estrutural e funciona com ambos os conjuntos de estilos carregados, inclusive na ordem invertida. Nenhum arquivo da Landing ou de seus mocks foi alterado.
- Contratos React, gerenciamento de foco, menus e tooltips posicionados em portais, seleção nativa, temporização de Toast e adaptação do shell são decisões de engenharia desta implementação onde o PDF não define comportamento ou API. Não representam novas regras de produto. Menus e tooltips respeitam os limites da viewport e podem ser usados dentro de um dialog.

## Catálogo e composições

No primeiro setup, se necessário, executar `npm ci` em `frontend/`. Para iniciar: `npm run dev -- --host 127.0.0.1 --port 5174`. Abrir `http://127.0.0.1:5174/design-system`. Categorias usam fragmento, por exemplo `#formularios` ou `#composicoes`.

Em Composições, Expandir prévia abre `/design-system?preview=dashboard` sem a sidebar do catálogo. IDs disponíveis: shell, dashboard, kanban, ficha, remessa e states. A mesma função Compositions e os mesmos componentes renderizam ambos os modos. O seletor troca a cena localmente; Voltar ao catálogo preserva a seleção em `?composition=...#composicoes`. Não usa a API de fullscreen do navegador. Esses acessos permanecem dentro do mesmo módulo exclusivo de desenvolvimento.

O import lazy do catálogo está dentro de `import.meta.env.DEV`. O Vite remove o módulo e sua árvore de dependências do build de produção. Não é um controle de segurança, mas uma separação de artefatos. A rota não existe no App de produção; o fallback atual mostra a Landing para caminhos desconhecidos.

Composições: Shell, Dashboard, Kanban de seis etapas, Ficha de remessa, formulário de Nova Remessa e Estados. São referências de apresentação baseadas nas páginas 3 a 8 do PDF. Dados sintéticos e ações locais claramente identificadas. Busca e filtros apenas reduzem os dados de exemplo; o formulário usa validação nativa e não calcula custos nem cria remessas.

As prévias reais estão dentro dos tabpanels associados. A sidebar destaca Produção em Kanban, Ficha e Nova Remessa, Visão geral no Dashboard e nenhum módulo nos exemplos estruturais Shell/Estados. Seus itens Visão geral e Produção alternam apenas as prévias disponíveis. O Kanban mantém rótulos e usa bordas semânticas discretas. O Dashboard distribui quatro indicadores em 1, 2 ou 4 colunas conforme a largura do seu contêiner, alinha seus valores/detalhes e preserva os tamanhos oficiais de 12/24/12 px. Nenhum indicador foi adicionado.

Para novas telas, começar pelo AppShell e pelos componentes do barrel. Reutilizar tokens via `var(--nome)` em classes da funcionalidade. A camada de recurso/página controla estado, consultas e regras; fornece dados às props, recebe callbacks e traduz resultados em loading/error/success. A biblioteca não deve importar essa camada ou executar seus serviços.

As diretrizes permanentes para novas telas e agentes estão no [AGENTS.md](../../AGENTS.md). A regra editorial e o princípio de personalidade por contexto continuam obrigatórios.

## Limites e próximos passos

Não há componentes pendentes da lista prioritária. Não incluídos: combobox pesquisável, seleção múltipla, date picker customizado, virtualização, ordenação de tabela, drag and drop, gráficos ou um pacote npm independente. Só devem ser adicionados mediante necessidade e especificação.

Auth, backend, contratos, dependências, lockfile e regras de negócio permanecem fora da alteração. Pendências de cadastro público no servidor, provisionamento por organização, recuperação segura, vulnerabilidades de ferramentas, política de URLs, favicon e CTAs legados continuam registradas em [brand-pilot](../brand-pilot/README.md). A Landing em main é a versão do commit aprovado; a reformulação não aprovada permanece somente no WIP.

## Validação histórica da Etapa 03

Os números e capturas desta seção registram a primeira entrega. A suíte reproduzível e as evidências refinadas da Etapa 03.2 estão na seção seguinte.

- Build de produção: `npm run build`, código 0, Vite 8.3.0, 1882 módulos. CSS público 29,96 kB e JS público 258,27 kB. Sem instalação ou alteração de dependências/lockfile.
- API: importação dos 37 exports confirmada no navegador. 19 verificações principais, 12 adicionais e 10 verificações de regressão/produção passaram. Incluem cópia de imports completos, campos, validação nativa, senha, seleção nativa, busca e limpeza, abas, paginação, menus por teclado e ponteiro, foco em diálogos, confirmação, Toast, estados, links seguros e IconButton em loading.
- Axe 4.10.3: zero violações em 44 cenários, com WCAG 2 A/AA, 2.1 AA, 2.2 AA e best practices. Matriz: oito categorias e seis composições em 1440 × 900, 768 × 1024 e 390 × 844, além de modal aberto e menu mobile aberto. Nenhuma regra suprimida.
- Revisão manual de contraste complementou os resultados inconclusivos do Axe em campos compostos sobrepostos por seus botões e abas fora da área visível da faixa rolável. As combinações efetivas foram verificadas, incluindo Ink/Surface 12,23:1 e Muted/Paper 4,74:1. Doze pares de texto usados passaram AA; controles e foco também usam combinações acima de 3:1. Os casos inconclusivos não são tratados como aprovação automática.
- Sem overflow horizontal da página nos 44 cenários. As regiões de tabela, abas e Kanban têm rolagem própria intencional. Verificação adicional em 320 px e emulação de toque: controles de pelo menos 44 px, campos de 16 px e textarea mínima de 96 px. Movimento reduzido verificado.
- Regressão visual: dez capturas de login/recuperação em 1920 × 1080, 1440 × 900, 1280 × 800, 768 × 1024 e 390 × 844 idênticas byte a byte às referências aprovadas. Landing do commit base também idêntica em 1440, 900 e 375 px. As referências existentes foram reutilizadas; comparações e hashes estão no JSON.
- Produção: catálogo, componentes exclusivos do catálogo e estilos `fio-catalog`/`fio-shell` ausentes dos artefatos. `/design-system` no preview público mostra o fallback existente da Landing. Nenhuma chamada à API de backend durante os fluxos públicos testados.
- Nenhum erro JavaScript novo. O 404 do favicon é preexistente e permanece fora desta etapa. Backend, autenticação aprovada, Landing, CSS global anterior, assets, dependências e lockfile sem alterações.

Ambiente validado: Chrome no Windows, teclado e emulação de viewport/toque. Safari, Firefox, leitor de tela, aparelho e teclado virtual reais permanecem pendentes. O alvo atual é React no navegador moderno com dialog e ResizeObserver; SSR e empacotamento independente não foram definidos. A aprovação automatizada não equivale a certificação integral WCAG. Os scripts de automação foram executados com ferramentas já disponíveis no ambiente, sem adicionar um framework de testes ao projeto.

Relatórios: [principal](evidence/validation.json), [adicional e contrastes](evidence/additional.json), [regressão e produção](evidence/regression.json).

## Validação reproduzível e acabamento da Etapa 03.2

Código da suíte: `frontend/scripts/verify-ui-kit.mjs`. Fixtures React em `frontend/scripts/fixtures/ui-kit-harness.jsx`, executadas sob StrictMode. Não fazem parte da API pública nem são importadas pelas rotas da aplicação.

Pré-requisitos: Node/npm compatíveis com o Vite instalado, dependências do lockfile disponíveis, Git, Chrome instalado ou um executável Chromium configurado. A automação usa **Playwright** e **axe-core** externos ao projeto. Nenhuma dependência foi adicionada ao package.json ou ao lockfile; apenas o script test:ui foi registrado. Se esses pacotes já forem resolvíveis pelo Node, não é necessário configurar seus caminhos. Caso contrário, apontar para uma instalação de ferramentas separada, sem instalar pacotes na aplicação:

```powershell
$env:FIO_PLAYWRIGHT_MODULE = 'C:\tools\fio-qa\node_modules\playwright'
$env:FIO_AXE_PATH = 'C:\tools\fio-qa\node_modules\axe-core\axe.min.js'
# Opcional. Sem esta variável, o Playwright usa o canal Chrome instalado.
$env:FIO_BROWSER_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
```

Os caminhos são exemplos e devem corresponder às ferramentas disponíveis. Em outros sistemas, exportar as mesmas variáveis para caminhos locais. Os caminhos dos assets do projeto são resolvidos pela própria suíte, sem depender do diretório pessoal de quem executou a entrega.

Em `frontend/`:

```sh
npm run build
npm run test:ui -- --require-axe
```

A suíte inicia dev server e preview próprios, em portas livres e somente no loopback, e encerra os processos que iniciou. Não utiliza nem encerra servidores de trabalho existentes. Exige build prévio. Retorna código diferente de zero em falhas ou quando --require-axe é usado sem Axe. Sem essa opção, a ausência do Axe é registrada explicitamente como validação não executada.

Opções para uso direcionado:

```sh
# Servidores externos já ativos
npm run test:ui -- --url http://127.0.0.1:5174 --production-url http://127.0.0.1:4173 --require-axe
# Regressões específicas, sem recapturar imagens nem sobrescrever o relatório completo
npm run test:ui -- --filter "Modal|Tabs" --no-screenshots --out docs/ui-kit/evidence/local-recheck --require-axe
```

Cobertura: importação dos 37 componentes; Modal aberto/fechado, Escape, backdrop, desmontagem, foco e StrictMode; Tabs controlado e não controlado, remoção/desabilitação dinâmica, recuperação com pai que não aceita a notificação, listas vazias e totalmente desabilitadas; vazio do Kanban; coexistência entre controles legados/oficiais e inversão dos estilos; fontes sem auth.css; painéis reais, expansão/retorno e sidebar contextual; controles existentes; oito categorias em três tamanhos; seis prévias expandidas em cinco tamanhos; toque e reflow em 320 px; comparação de autenticação e Landing; exclusão do catálogo/fixtures do build; integridade do backend, dependências e arquivos protegidos.

As capturas da autenticação exigem igualdade byte a byte com as dez referências aprovadas. A Landing compara dimensões e pixels: aceita somente até 16 pixels com variação máxima de 1/255 por canal, para ruído isolado de rasterização do Chrome. Qualquer dimensão diferente, variação maior ou quantidade acima do limite falha. Os valores efetivamente encontrados ficam no relatório; não se usa tolerância percentual ampla. A coexistência também exige igualdade das medidas e estilos dos dois conjuntos de controles antes/depois da inversão.

Fixtures de imagem necessárias à reprodução: as dez referências de autenticação em `docs/brand-pilot/evidence/01.1/` e `after-landing-1440.png`, `after-landing-900.png`, `after-landing-375.png` em `docs/brand-pilot/evidence/`. As três referências da Landing são incluídas explicitamente na consolidação, apesar da regra de ignore do histórico. Representam a página base preservada, não uma aprovação ou retomada da reformulação suspensa.

Relatório atual: [03.2/validation.json](evidence/03.2/validation.json). As verificações usam somente dados sintéticos e não executam serviços de negócio. As limitações de navegador/aparelho/leitor de tela e o favicon preexistente permanecem. Os resultados inconclusivos de contraste do Axe exigem revisão manual, sem supressão de regras. A suíte não equivale a uma certificação integral de acessibilidade.

Resultado final da Etapa 03.2: build aprovado, 72 verificações aprovadas, 60 cenários do Axe sem violações e 11 capturas expandidas. Login/recuperação idênticos às dez referências aprovadas. Landing idêntica às referências em 1440, 900 e 375 px. Na comparação antes/depois de carregar e reordenar estilos, os controles mantiveram as medidas e cores; a imagem completa apresentou somente dois pixels com delta máximo 1/255. Nenhum erro JavaScript novo. O catálogo, a prévia expandida e as fixtures estão ausentes do build público. O backend e os arquivos protegidos passaram pela verificação de integridade. Build público: CSS 29,96 kB e JS 257,30 kB. Nenhuma dependência atualizada ou instalada durante a rodada.

Capturas refinadas, sem a interface do catálogo ao redor:

| Composição | Evidências |
| --- | --- |
| Shell | [1440 × 900](evidence/03.2/expanded-shell-1440x900.png) |
| Dashboard | [1920 × 1080](evidence/03.2/expanded-dashboard-1920x1080.png), [1440 × 900](evidence/03.2/expanded-dashboard-1440x900.png), [768 × 1024](evidence/03.2/expanded-dashboard-768x1024.png), [390 × 844](evidence/03.2/expanded-dashboard-390x844.png) |
| Kanban | [1920 × 1080](evidence/03.2/expanded-kanban-1920x1080.png), [1440 × 900](evidence/03.2/expanded-kanban-1440x900.png) |
| Ficha | [1440 × 900](evidence/03.2/expanded-ficha-1440x900.png) |
| Nova Remessa | [1440 × 900](evidence/03.2/expanded-remessa-1440x900.png), [390 × 844](evidence/03.2/expanded-remessa-390x844.png) |
| Estados | [1440 × 900](evidence/03.2/expanded-states-1440x900.png) |

## Capturas históricas da Etapa 03

Todas usam dados sintéticos, sem credenciais ou contatos pessoais. São 27 PNGs selecionados, com aproximadamente 4,1 MB no total.

| Grupo | Evidências |
| --- | --- |
| Fundamentos | [Desktop](evidence/fundamentos-1440.png), [tablet](evidence/fundamentos-768.png) |
| Ações | [Variantes e estados](evidence/acoes-1440.png) |
| Formulários | [Desktop](evidence/formularios-1440.png), [mobile](evidence/formularios-390.png), [toque](evidence/formularios-toque-390.png), [documentação expandida](evidence/documentacao-form-field.png) |
| Navegação | [Desktop](evidence/navegacao-1440.png), [mobile](evidence/navegacao-390.png), [menu mobile](evidence/menu-mobile-390.png), [dropdown](evidence/dropdown-1440.png) |
| Dados | [Componentes](evidence/dados-1440.png) |
| Feedback | [Componentes](evidence/feedback-1440.png), [modal](evidence/modal-1440.png), [confirmação](evidence/confirmacao-1440.png) |
| Operacionais | [Componentes](evidence/operacionais-1440.png) |
| Shell | [Referência](evidence/composicao-shell-1440.png) |
| Dashboard | [Desktop](evidence/composicao-dashboard-1440.png), [mobile](evidence/composicao-dashboard-390.png) |
| Kanban | [Desktop](evidence/composicao-kanban-1440.png), [tablet](evidence/composicao-kanban-768.png) |
| Ficha | [Referência](evidence/composicao-ficha-1440.png) |
| Nova Remessa | [Desktop](evidence/composicao-nova-remessa-1440.png), [mobile](evidence/composicao-nova-remessa-390.png) |
| Estados | [Vazio](evidence/composicao-estados-1440.png), [erro](evidence/composicao-erro-1440.png), [carregamento](evidence/composicao-carregamento-1440.png) |

## Preservação e Git

Landing não aprovada preservada na branch local `wip/landing-creative-redesign`, checkpoint `d1e68738e88936b1dfe52d7788cd988404c2d8f3`. UI Kit desenvolvido na branch independente `feat/fio-ui-kit`, criada do commit aprovado `7c2e91c97a8aa5154f5b899d87e8f48d6a1c4959`. As Etapas 03 e 03.2 mantiveram a entrega no working tree até a revisão conclusiva. A consolidação local da Etapa 03.3 reúne biblioteca, documentação, scripts, fixtures e evidências selecionadas. O ZIP preexistente fica fora do commit. Não há merge com main, integração do WIP, push ou deploy.
