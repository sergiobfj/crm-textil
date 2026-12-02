# FIO frontend

## Escopo e estrutura

- `frontend/`: React com JSX e Vite. `src/pages/` compõe páginas; `src/features/` contém exemplos ou recursos específicos; `src/components/ui/` contém a biblioteca visual; `src/components/auth/` pertence à autenticação aprovada.
- UI Kit: importar de `frontend/src/components/ui/index.js`. Consultar `docs/ui-kit/README.md` e o catálogo local `/design-system` antes de criar componentes.
- Backend, banco, autenticação de servidor, contratos e regras de negócio são responsabilidades separadas. Componentes visuais recebem dados e callbacks por props. Não consultar APIs, persistir dados ou inferir permissões dentro da biblioteca.
- A Landing criativa não aprovada foi preservada em `wip/landing-creative-redesign`. Não usar esse WIP como referência aprovada nem retomá-lo incidentalmente.

## Fontes oficiais

Prioridade: `FIO_Brand_Book.pdf`, `FIO_CRM_Design_System.pdf` do pacote oficial FIO_Entrega, assets oficiais e autenticação “Entre linhas” aprovada no commit `7c2e91c97a8aa5154f5b899d87e8f48d6a1c4959`. Histórico e pendências: `docs/brand-pilot/README.md`.

- Tokens em `frontend/src/styles/tokens.css`. Preservar aliases legados; não substituir cores globalmente.
- Componentes operacionais em `frontend/src/components/ui/`, CSS isolado em `frontend/src/styles/ui.css` com prefixo `fio-`.
- Fontes locais Inter e DM Serif Display, famílias `FIO Inter` e `FIO DM Serif Display`. Licenças em `src/assets/fonts/`. Declarações compartilhadas em `styles/fonts.css`, importadas por `main.jsx` e pelo barrel. A biblioteca não depende de `auth.css`.
- Nunca recriar, distorcer ou editar o lettering. Usar o SVG oficial em `src/assets/brand/`.

## Novas interfaces

1. Procurar o componente e a composição existentes. Reutilizar antes de criar. Exemplos de Shell, Dashboard, Kanban, Ficha, Nova Remessa e Estados ficam no catálogo e não são módulos operacionais.
2. Compor com AppShell, PageHeader e os controles da biblioteca. Usar componentes com PascalCase, props camelCase, arquivos por responsabilidade e classes `fio-`. Callbacks seguem a intenção: `onValueChange(value)`, `onPageChange(page)`, `onSelect(id)`; eventos nativos mantêm `onChange(event)`.
3. Centralizar novos valores reutilizáveis em tokens. Manter Inter nas operações, escala do Design System, grid de 8 px, controles de 36 px, alvos de toque de 44 px, sidebar de 224/64 px e topbar de 64 px. DM Serif Display é editorial, não fonte de tabelas ou formulários.
4. Preservar a identidade com hierarquia, densidade e acabamento apropriados ao contexto. Consistência não exige repetir a mesma composição. Não aplicar grafismos do login em todas as telas.
5. Entregar estados aplicáveis, responsividade, validação e documentação de props. Não inventar sucesso de operações, clientes, resultados ou funcionalidades prontas.
6. `components/ui/Button.jsx` e `Badge.jsx` são adaptadores legados. Não importar em novas telas. Os controles oficiais são exportados pelo barrel a partir de `button-control.jsx` e `badge-status.jsx`; usam somente classes `fio-`. Não misturar classes legadas `.button`/`.badge` nos componentes oficiais.
7. Tabs recupera o primeiro ID habilitado quando a seleção deixa de ser válida e chama `onValueChange(id)`, ou `null` sem opções habilitadas. Pais controlados devem aceitar esse contrato. Não mover o conteúdo de uma aba para fora de seu tabpanel. Modal é controlado por open/onClose e restaura foco somente ao encerrar uma sessão aberta.

## Execução e referências

- Em `frontend/`: `npm run dev -- --host 127.0.0.1 --port 5174`. Instalar com `npm ci` somente no primeiro setup, se faltarem as dependências do lockfile.
- Catálogo: `/design-system`. Composições: `/design-system#composicoes`. Prévia sem a interface do catálogo: `/design-system?preview=dashboard` e demais IDs `shell`, `kanban`, `ficha`, `remessa`, `states`. A ação Voltar ao catálogo mantém a composição escolhida.
- Build: `npm run build`. Verificação reproduzível: `npm run test:ui -- --require-axe`, com Playwright, Chrome/Chromium e Axe externos configurados conforme `docs/ui-kit/README.md`. A suíte inicia e encerra servidores locais próprios e não instala ferramentas.
- Para futuras integrações, manter consultas, mutações, validação de negócio e autorização nos recursos/páginas consumidores. Transformar seus resultados em props e callbacks dos componentes; não importar módulos de negócio dentro de `components/ui/`.

## Linguagem e acessibilidade

- Regra permanente: não usar hífens, travessões ou semelhantes para pontuar ou separar ideias em textos visíveis. Preservar usos ortográficos como e-mail e boas-vindas, código, URLs, números e nomes oficiais. Revisar em contexto, sem substituições automáticas indiscriminadas.
- Labels persistentes; FormField para ajuda e erro associado. Preservar validação nativa, type, autocomplete e semântica. Um h1 por página e níveis coerentes em composições aninhadas.
- Todas as ações devem funcionar por teclado, com foco visível. Menus e abas mantêm seus padrões de teclado; diálogos contêm e devolvem foco. Não tornar cards ou linhas inteiras clicáveis sem semântica apropriada.
- WCAG AA: texto normal com pelo menos 4,5:1; controles e foco com pelo menos 3:1. Orange não é texto pequeno sobre branco nem o único indicador de foco. Muted sobre Cream não atende texto pequeno. Usar Ink nesses casos.
- Estados incluem texto, não apenas cor. Ícones funcionais Lucide, traço 1,5 px. Respeitar movimento reduzido. Testar reflow, toque, zoom, foco e overflow.

## Limites

- Não alterar a autenticação aprovada ou estilos globais incidentalmente. Testar regressão ao evoluir tokens ou componentes legados.
- Não introduzir gradientes decorativos, glow, neon, glassmorphism, sombras gratuitas, excesso de cards ou raios exagerados. Elevação pertence a sobreposições reais.
- Não adicionar bibliotecas, atualizar dependências, alterar lockfile, backend ou integrações sem necessidade e autorização no escopo ativo.
- Não conectar exemplos a serviços nem usar dados pessoais. Não versionar node_modules, builds, caches, credenciais ou capturas com dados sensíveis.
- O catálogo deve continuar exclusivamente em desenvolvimento. Manter o import condicionado a `import.meta.env.DEV` em `App.jsx` e verificar que o build não emite catálogo ou biblioteca ainda não usada publicamente.
- Acesso B2B é controlado por organização. Não criar autocadastro público. Ocultar formulários no frontend não substitui segurança no servidor. Recuperação real exige links seguros, temporários e de uso único; nunca enviar senhas.

## Validação

Executar build e verificar imports, interações locais, teclado, estados, contraste, Axe quando disponível, responsividade e regressão nas telas existentes. Registrar limitações. Não fazer commit, staging, push ou deploy sem autorização específica.
