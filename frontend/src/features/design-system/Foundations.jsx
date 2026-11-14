import * as UI from '../../components/ui'

const colors = [['Ink', 'ink', '#173B37'], ['Ink Deep', 'ink-deep', '#0F2C29'], ['Orange', 'orange', '#E97845'], ['Paper', 'paper', '#F7F7F4'], ['Cream', 'cream', '#ECE8DD'], ['Surface', 'surface', '#FFFFFF'], ['Mint', 'mint', '#A8D4BB'], ['Sand', 'sand', '#D8B57A'], ['Muted', 'muted', '#64716E'], ['Line', 'line', '#D9DDDA']]
const typography = [
  ['Editorial', 'display', 'O cuidado está nos detalhes.', 'DM Serif Display · 32 / 40 · 400'],
  ['Título de página', 'page-title', 'Produção', 'Inter · 22 / 28 · 600'],
  ['Título de seção', 'section-title', 'Dados da remessa', 'Inter · 16 / 24 · 600'],
  ['Indicador', 'kpi', 'R$ 2.775,00', 'Inter · 24 / 32 · 600'],
  ['Corpo', 'body', 'Cada informação no seu lugar.', 'Inter · 14 / 20 · 400'],
  ['Compacto', 'compact', 'Vestido Viscose Flora', 'Inter · 13 / 20 · 400'],
  ['Rótulo', 'label', 'Previsão de entrega', 'Inter · 12 / 16 · 500'],
  ['Grupo', 'group', 'OPERAÇÃO', 'Inter · 11 / 16 · 600'],
]

export function Foundations() {
  return <div className="fio-reference-stack">
    <div className="fio-catalog-intro"><p>FIO</p><h2>Precisão para o trabalho.<br />Identidade em cada detalhe.</h2><span>Fundação operacional baseada no Brand Book, no CRM Design System e na autenticação aprovada.</span></div>
    <UI.Card title="Paleta institucional" headingAs="h2"><div className="fio-swatches">{colors.map(([name, token, hex]) => <div className="fio-swatch" key={token}><span style={{ background: `var(--${token})` }} aria-hidden="true" /><strong>{name}</strong><code>--{token}</code><span>{hex}</span></div>)}</div></UI.Card>
    <UI.Card title="Estados semânticos" headingAs="h2"><div className="fio-demo-grid">{[['info', 'Informação'], ['success', 'Sucesso'], ['warning', 'Atenção'], ['danger', 'Erro']].map(([tone, title]) => <UI.Alert key={tone} tone={tone} title={title}>Texto e cor trabalham juntos para comunicar o estado.</UI.Alert>)}</div></UI.Card>
    <UI.Card title="Tipografia" headingAs="h2"><div className="fio-type-list">{typography.map(([label, token, text, specification]) => <div key={token}><div><span className="fio-label">{label}</span><span className="fio-demo-caption">{specification}</span></div><p className={`fio-type-${token}`}>{text}</p></div>)}</div></UI.Card>
    <UI.Card title="Ritmo e geometria" headingAs="h2"><div className="fio-demo-grid"><div><h3 className="fio-section-title">Espaçamento</h3><div className="fio-spacing-list">{[4, 8, 12, 16, 24, 32, 48, 64].map(space => <div key={space}><code>--space-{space}</code><span style={{ width: `var(--space-${space})` }} /><span>{space} px</span></div>)}</div></div><div className="fio-demo-stack"><UI.Table caption="Dimensões operacionais" columns={[{ key: 'part', header: 'Elemento' }, { key: 'value', header: 'Dimensão' }]} rows={[{ id: 'input', part: 'Controle padrão', value: '36 px' }, { id: 'touch', part: 'Alvo em toque', value: '44 px' }, { id: 'sidebar', part: 'Sidebar', value: '224 / 64 px' }, { id: 'topbar', part: 'Topbar', value: '64 px' }, { id: 'radius', part: 'Controle / card / modal', value: '6 / 8 / 12 px' }]} /><p className="fio-demo-caption">Bordas de 1 px. Elevação reservada a superfícies sobrepostas. O shell adapta a navegação abaixo de 800 px de largura própria.</p></div></div></UI.Card>
    <UI.Card title="Acessibilidade e interação" headingAs="h2"><div className="fio-demo-grid"><div className="fio-demo-stack"><UI.FormField label="Foco visível" hint="Use Tab para inspecionar o contorno de foco."><UI.Input placeholder="Exemplo de campo" /></UI.FormField><UI.Button variant="secondary">Exemplo de ação</UI.Button></div><div className="fio-demo-stack"><p className="fio-demo-caption">Contorno Ink de 2 px, separado por 3 px. A borda Orange sinaliza foco sem ser a única indicação. Controles usam Muted na borda para atender contraste não textual.</p><p className="fio-demo-caption">Ícones Lucide com traço de 1,5 px. Transições de 120 ms. Movimento reduzido desativa rotação e pulsação. Nenhuma animação decorativa.</p></div></div></UI.Card>
  </div>
}
