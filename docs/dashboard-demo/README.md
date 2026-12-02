# Dashboard demonstrativo

O dashboard criado em `frontend/src/pages/DashboardPage.jsx` (commits `f943518` e `4f812a8`) foi incorporado na integração de 02/12/2026 como **demonstração**. Ele não é um módulo operacional e não está integrado ao backend.

## Situação atual

- Rota `/dashboard` disponível somente em desenvolvimento (`npm run dev`). Em produção, a rota cai na Landing, como `/design-system`. O build público não contém a página nem seus estilos.
- Dados fictícios, persistidos apenas no `localStorage` do navegador (`fio-dashboard-demo-orders` e `fio-dashboard-demo-resources`).
- Um aviso permanente no topo do conteúdo identifica a demonstração.
- Os estilos `dashboard.css`, `dashboard-interactions.css` e `dashboard-modules.css` usam classes globais. Eles são importados pela própria página e carregados somente nessa rota, para não alterar Landing, Login e Design System. Na versão anterior, importados em `main.jsx`, alteravam `.kanban-column` e `.module-card` da Landing.
- Fora o aviso e a importação local dos estilos, o conteúdo e o visual da página são os do commit original. A comparação de página inteira em 1440 px não encontrou diferença de pixels.

Para expor a página fora do desenvolvimento, decidir antes a estratégia do dashboard real e remover a condição `import.meta.env.DEV` da rota em `frontend/src/App.jsx`.

## Divergências a tratar no desenvolvimento funcional

| Tema | Dashboard demonstrativo | Referência oficial |
| --- | --- | --- |
| Fluxo de produção | Quatro etapas: Corte, Em costura, Revisão, Pronto | Seis etapas: A enviar, Enviado, Em costura, Pronto para coleta, Conferência, Concluído (composições Kanban, Ficha e Nova Remessa do catálogo) |
| Quantidades da remessa | Apenas quantidade de peças por lote | Enviada, aprovada, defeituosa, pendente, devolvida e perdas, independentes do status visual |
| Componentes | Marcação e CSS próprios | AppShell, Sidebar, Topbar, MetricCard, Table, KanbanColumn e demais exports de `components/ui/index.js` |
| Logotipo | `fio` recriado em texto com Georgia | SVG oficial (`frontend/src/assets/brand/`), versão compacta na sidebar |
| Tipografia | `--display` (Georgia) e `--font` (Inter do sistema) | `FIO DM Serif Display` editorial e `FIO Inter` na interface, carregadas localmente |
| Geometria | Sidebar 252 px, topbar 76 px, cores fixas em hexadecimal | Sidebar 224/64 px, topbar 64 px, tokens de `tokens.css` |
| Acabamento | Gradiente no cartão de agenda, sombras e deslocamento no hover | Sem gradientes decorativos; elevação apenas em sobreposições |
| Dados de exemplo | Nome de pessoa real no perfil e na saudação | Dados sintéticos, sem dados pessoais |
| Texto | Travessão em mensagem de busca | Regra editorial sem hífens ou travessões como pontuação |
| Responsividade | Largura de 434 px em viewport de 390 px (rolagem horizontal) | Sem overflow horizontal da página |

Ao construir os módulos reais, partir dos componentes do UI Kit e das composições do catálogo, e usar este dashboard apenas como referência de conteúdo.
