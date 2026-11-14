import { useState } from 'react'
import { ArrowLeft, Bell, ClipboardList, Expand, LayoutDashboard, Package, Plus, Settings, Shirt, Users } from 'lucide-react'
import * as UI from '../../components/ui'
import { sampleColumns, sampleRows } from './ComponentDemo'

const scenes = [
  { id: 'shell', label: 'Shell' }, { id: 'dashboard', label: 'Dashboard' }, { id: 'kanban', label: 'Kanban' },
  { id: 'ficha', label: 'Ficha' }, { id: 'remessa', label: 'Nova remessa' }, { id: 'states', label: 'Estados' },
]
const titles = { shell: 'Área de trabalho', dashboard: 'Visão geral', kanban: 'Produção', ficha: 'Remessa R-195', remessa: 'Nova remessa', states: 'Estados da interface' }
const groups = [
  { id: 'general', label: 'Geral', items: [{ id: 'overview', label: 'Visão geral', icon: <LayoutDashboard /> }] },
  { id: 'operation', label: 'Operação', items: [{ id: 'production', label: 'Produção', icon: <Package /> }, { id: 'products', label: 'Produtos', icon: <Shirt /> }] },
  { id: 'commercial', label: 'Comercial', items: [{ id: 'people', label: 'Pessoas', icon: <Users /> }, { id: 'orders', label: 'Pedidos', icon: <ClipboardList /> }] },
  { id: 'management', label: 'Gestão', items: [{ id: 'settings', label: 'Configurações', icon: <Settings /> }] },
]

function Dashboard({ notify }) {
  return <div className="fio-reference-stack fio-reference-dashboard"><div className="fio-reference-metrics"><UI.MetricCard className="fio-reference-metric-primary" label="Remessas ativas" value="10" detail="1 prazo para revisar" tone="warning" /><UI.MetricCard label="Pedidos pendentes" value="7" detail="Dados demonstrativos" /><UI.MetricCard label="Itens em estoque" value="4.320" detail="Contagem de exemplo" /><UI.MetricCard label="Receita do período" value="R$ 48.250,00" detail="Valores sintéticos" /></div>
    <div className="fio-reference-columns"><div className="fio-reference-stack"><UI.Card title="Atividades recentes"><ol className="fio-reference-history"><li><strong>Remessa R-195 pronta para coleta</strong><span>Oficina exemplo · Hoje às 09:40</span></li><li><strong>Pedido P-1042 conferido</strong><span>Cliente exemplo · Hoje às 09:15</span></li><li><strong>Entrada de tecido registrada</strong><span>Estoque de insumos · Ontem às 16:30</span></li></ol></UI.Card><UI.Table caption="Movimentações operacionais demonstrativas" columns={sampleColumns} rows={sampleRows} /></div><div className="fio-reference-stack"><UI.Card title="Alertas de estoque"><div className="fio-demo-stack"><UI.Alert tone="warning" title="Viscose Estampa Flora">Saldo de exemplo: 42 m. Mínimo: 80 m.</UI.Alert><UI.Alert tone="warning" title="Malha Piquet">Saldo de exemplo: 38 kg. Mínimo: 50 kg.</UI.Alert></div></UI.Card><UI.Card title="Ações rápidas"><UI.Button leadingIcon={<Plus />} onClick={() => notify('Exemplo de ação. Nenhuma remessa foi criada.')}>Nova remessa</UI.Button></UI.Card></div></div>
  </div>
}

function Kanban({ notify }) {
  const [query, setQuery] = useState('')
  const [stage, setStage] = useState('all')
  const columns = [{ id: 'send', title: 'A enviar', tone: 'neutral', rows: [sampleRows[1]] }, { id: 'sent', title: 'Enviado', tone: 'info', rows: [] }, { id: 'sew', title: 'Em costura', tone: 'accent', rows: [sampleRows[0]] }, { id: 'collect', title: 'Pronto para coleta', tone: 'success', rows: [] }, { id: 'check', title: 'Conferência', tone: 'warning', rows: [] }, { id: 'done', title: 'Concluído', tone: 'success', rows: [sampleRows[2]] }]
  return <div className="fio-reference-stack"><UI.FilterBar search={{ value: query, onValueChange: setQuery, label: 'Buscar remessa demonstrativa', placeholder: 'Buscar remessa ou produto' }} actions={<UI.Button leadingIcon={<Plus />} onClick={() => notify('Ação demonstrativa. Nenhuma remessa foi criada.')}>Nova remessa</UI.Button>}><UI.Select aria-label="Etapa demonstrativa" value={stage} onChange={event => setStage(event.target.value)} options={[{ value: 'all', label: 'Todas as etapas' }, ...columns.map(column => ({ value: column.id, label: column.title }))]} /></UI.FilterBar>
    <div className="fio-reference-kanban" role="region" aria-label="Quadro demonstrativo de produção" tabIndex={0}>{columns.filter(column => stage === 'all' || stage === column.id).map(column => {
      const rows = column.rows.filter(row => `${row.reference} ${row.product}`.toLowerCase().includes(query.toLowerCase()))
      return <UI.KanbanColumn key={column.id} title={column.title} tone={column.tone} count={rows.length}>{rows.map(row => <UI.KanbanCard key={row.id} reference={row.reference} title={row.product} meta={[{ label: 'Facção', value: 'Oficina exemplo' }, { label: 'Peças', value: row.quantity }]} actions={<UI.Button variant="ghost" size="sm" onClick={() => notify(`Referência demonstrativa ${row.reference}. Nenhum módulo foi aberto.`)}>Ver detalhes</UI.Button>} />)}</UI.KanbanColumn>
    })}</div>
  </div>
}

function Record() {
  return <div className="fio-reference-stack"><div className="fio-demo-row"><UI.Badge tone="info">Em costura</UI.Badge><span className="fio-demo-caption">Etapa 3 de 6 · Previsão de retorno em 18/10/2026</span></div><div className="fio-reference-metrics"><UI.MetricCard label="Quantidade enviada" value="150" /><UI.MetricCard label="Recebida" value="0" /><UI.MetricCard label="Aprovada" value="Não conferida" /><UI.MetricCard label="Pendente" value="150" /></div><div className="fio-reference-columns"><div className="fio-reference-stack"><UI.Card title="Dados da remessa"><dl className="fio-reference-definition"><div><dt>Produto</dt><dd>Vestido Viscose Flora</dd></div><div><dt>Facção</dt><dd>Oficina exemplo</dd></div><div><dt>Data de envio</dt><dd>06/10/2026</dd></div><div><dt>Valor previsto</dt><dd>R$ 2.775,00</dd></div></dl></UI.Card><UI.Table caption="Itens e grade demonstrativa" columns={[{ key: 'product', header: 'Produto' }, { key: 'size', header: 'Tamanho' }, { key: 'quantity', header: 'Quantidade', align: 'end' }]} rows={['P', 'M', 'G', 'GG'].map((size, index) => ({ id: size, product: 'Vestido Viscose Flora', size, quantity: [30, 50, 50, 20][index] }))} /><UI.Card title="Conferência de qualidade"><UI.Alert title="Conferência pendente">As quantidades serão apresentadas após a devolução e contagem do lote.</UI.Alert></UI.Card></div><div className="fio-reference-stack"><UI.Card title="Histórico demonstrativo"><ol className="fio-reference-history"><li><strong>Costura iniciada</strong><span>07/10/2026 às 09:12</span></li><li><strong>Enviado para a facção</strong><span>06/10/2026 às 16:40</span></li><li><strong>Remessa criada</strong><span>05/10/2026 às 14:22</span></li></ol></UI.Card><UI.Card title="Informações complementares"><UI.Alert title="Custo previsto">O valor demonstrativo não gera um lançamento financeiro.</UI.Alert></UI.Card></div></div></div>
}

function ShipmentForm({ notify }) {
  return <form className="fio-reference-columns" onSubmit={event => { event.preventDefault(); notify('Exemplo validado localmente. Nenhum dado foi enviado.') }}>
    <div className="fio-reference-stack"><UI.Card title="Produto"><div className="fio-demo-grid"><UI.FormField label="Modelo/produto" required><UI.Select defaultValue="" placeholder="Selecione um produto" options={[{ value: 'polo', label: 'Camiseta Polo Piquê' }, { value: 'dress', label: 'Vestido Viscose Flora' }]} /></UI.FormField><UI.FormField label="Cor" required><UI.Select defaultValue="" placeholder="Selecione uma cor" options={[{ value: 'cru', label: 'Cru' }, { value: 'marinho', label: 'Azul marinho' }]} /></UI.FormField></div></UI.Card>
      <UI.Card title="Grade de tamanhos"><div className="fio-reference-sizes">{['P', 'M', 'G', 'GG'].map(size => <UI.FormField key={size} label={size}><UI.Input type="number" min="0" step="1" defaultValue="0" /></UI.FormField>)}</div></UI.Card>
      <UI.Card title="Facção e prazo"><div className="fio-demo-grid"><UI.FormField label="Facção responsável" required><UI.Select defaultValue="" placeholder="Selecione" options={[{ value: 'example', label: 'Oficina exemplo' }]} /></UI.FormField><UI.FormField label="Previsão de entrega" required><UI.Input type="date" /></UI.FormField><UI.FormField label="Mão de obra por peça" hint="Valor demonstrativo em reais."><UI.Input type="number" min="0" step="0.01" inputMode="decimal" /></UI.FormField></div></UI.Card>
      <UI.Card title="Insumos enviados"><div className="fio-demo-grid"><UI.FormField label="Insumo"><UI.Input defaultValue="Malha Piquet" /></UI.FormField><UI.FormField label="Quantidade"><UI.Input placeholder="Ex.: 64 kg" /></UI.FormField></div></UI.Card><UI.Card title="Observações"><UI.FormField label="Orientações para a facção"><UI.Textarea placeholder="Informações adicionais para o lote." /></UI.FormField></UI.Card>
    </div><div className="fio-reference-stack"><UI.Card title="Resumo do exemplo"><div className="fio-demo-stack"><UI.Alert title="Formulário de referência">A validação é nativa. Não há criação de remessas, cálculo de custos ou envio de dados.</UI.Alert><UI.Button type="submit" leadingIcon={<Plus />}>Validar exemplo</UI.Button><UI.Button type="reset" variant="secondary">Limpar formulário</UI.Button></div></UI.Card></div>
  </form>
}

function States({ notify }) {
  const [state, setState] = useState('empty')
  return <div className="fio-reference-stack"><UI.ButtonGroup label="Estado da composição">{[['empty', 'Vazio'], ['error', 'Erro'], ['loading', 'Carregamento']].map(([id, label]) => <UI.Button key={id} variant={state === id ? 'primary' : 'secondary'} aria-pressed={state === id} onClick={() => setState(id)}>{label}</UI.Button>)}</UI.ButtonGroup>
    <UI.Card title="Área de registros">{state === 'empty' ? <UI.EmptyState title="Nenhuma remessa encontrada" description="Revise a busca ou limpe os filtros para consultar outros registros." action={<UI.Button variant="secondary" onClick={() => notify('Exemplo de limpeza. Não há serviço conectado.')}>Limpar filtros</UI.Button>} /> : state === 'error' ? <UI.Alert tone="danger" role="alert" title="Não foi possível carregar os registros" action={<UI.Button variant="secondary" onClick={() => notify('Exemplo de nova tentativa. Não há serviço conectado.')}>Tentar novamente</UI.Button>}>Os dados desta prévia são sintéticos.</UI.Alert> : <div className="fio-demo-stack" role="status" aria-label="Carregando registros demonstrativos"><UI.Skeleton width="40%" />{[1, 2, 3].map(item => <UI.Skeleton key={item} height="36px" />)}<UI.Button loading>Carregando</UI.Button></div>}</UI.Card>
    <UI.Card title="Validação contextual"><div className="fio-demo-grid"><UI.FormField label="Previsão de entrega" required error="Informe a previsão de entrega."><UI.Input type="date" /></UI.FormField><UI.FormField label="Referência" success="Formato do exemplo válido."><UI.Input value="R-195" readOnly /></UI.FormField></div></UI.Card>
  </div>
}

function initialScene() {
  const params = new URLSearchParams(window.location.search)
  const requested = params.get('preview') || params.get('composition')
  return scenes.some(item => item.id === requested) ? requested : 'dashboard'
}

export function Compositions({ notify, expanded = false }) {
  const [scene, setScene] = useState(initialScene)
  const selectScene = next => {
    if (!scenes.some(item => item.id === next)) return
    setScene(next)
    const url = new URL(window.location.href)
    url.searchParams.set(expanded ? 'preview' : 'composition', next)
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  }
  const activeId = ['kanban', 'ficha', 'remessa'].includes(scene)
    ? 'production' : scene === 'dashboard' ? 'overview' : undefined
  const preview = (
    <div data-composition={scene}>
      <UI.AppShell
        embedded={!expanded}
        sidebar={{
          groups, companyName: 'Empresa exemplo', activeId,
          onSelect: id => {
            if (id === 'overview') selectScene('dashboard')
            else if (id === 'production') selectScene('kanban')
            else notify('Navegação demonstrativa. Nenhum módulo foi aberto.')
          },
          footer: <UI.Avatar name="Pessoa exemplo" />,
        }}
        topbar={{
          title: titles[scene], headingAs: expanded ? 'h1' : 'h2',
          breadcrumb: <UI.Breadcrumb items={[{ label: 'Prévia' }, { label: titles[scene] }]} />,
          actions: <><UI.Tooltip content="Exemplo sem notificações reais"><UI.IconButton label="Notificações da prévia" onClick={() => notify('Não há notificações reais nesta prévia.')}><Bell /></UI.IconButton></UI.Tooltip><UI.Avatar name="Pessoa exemplo" /></>,
        }}
      >
        {expanded && <h2 className="fio-sr-only">Conteúdo demonstrativo</h2>}
        {scene === 'shell' ? <UI.EmptyState title="Área de conteúdo" description="Grid de 8 px. Sidebar de 224 px, versão recolhida de 64 px e topbar de 64 px. Espaçamento de conteúdo de 24 px." />
          : scene === 'dashboard' ? <Dashboard notify={notify} />
          : scene === 'kanban' ? <Kanban notify={notify} />
          : scene === 'ficha' ? <Record />
          : scene === 'remessa' ? <ShipmentForm notify={notify} />
          : <States notify={notify} />}
      </UI.AppShell>
    </div>
  )

  if (expanded) return (
    <div className="fio-preview">
      <div className="fio-preview-toolbar" role="region" aria-label="Controles da prévia">
        <p>Prévia de interface <span>Dados demonstrativos</span></p>
        <UI.Select aria-label="Composição da prévia" value={scene} onChange={event => selectScene(event.target.value)} options={scenes.map(item => ({ value: item.id, label: item.label }))} />
        <UI.Button variant="secondary" leadingIcon={<ArrowLeft />} href={`/design-system?composition=${scene}#composicoes`}>Voltar ao catálogo</UI.Button>
      </div>
      {preview}
    </div>
  )

  return (
    <div className="fio-reference-stack">
      <div className="fio-reference-actions">
        <UI.Button href={`/design-system?preview=${scene}`} variant="secondary" leadingIcon={<Expand />}>Expandir prévia</UI.Button>
      </div>
      <UI.Alert title="Referência de interface">Composição visual baseada nas páginas 3 a 8 do FIO CRM Design System. Dados sintéticos. Nenhum módulo operacional ou integração está implementado.</UI.Alert>
      <UI.Tabs label="Composições de referência" value={scene} onValueChange={selectScene} items={scenes.map(item => ({ ...item, content: item.id === scene ? preview : null }))} />
    </div>
  )
}
