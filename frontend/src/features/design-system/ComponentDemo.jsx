import { useState } from 'react'
import { Bell, Copy, LayoutDashboard, Package, Plus, Settings, SlidersHorizontal, Trash2 } from 'lucide-react'
import * as UI from '../../components/ui'

export const sampleColumns = [
  { key: 'reference', header: 'Remessa' }, { key: 'product', header: 'Produto' },
  { key: 'quantity', header: 'Peças', align: 'end' },
  { key: 'status', header: 'Etapa', render: value => <UI.Badge tone={value === 'Concluída' ? 'success' : 'info'}>{value}</UI.Badge> },
]
export const sampleRows = [
  { id: '1', reference: 'R-195', product: 'Vestido Viscose Flora', quantity: 180, status: 'Em costura' },
  { id: '2', reference: 'R-196', product: 'Camisa Linho', quantity: 240, status: 'A enviar' },
  { id: '3', reference: 'R-197', product: 'Bermuda Sarja', quantity: 120, status: 'Concluída' },
]
export const sampleGroups = [{ id: 'general', label: 'Geral', items: [{ id: 'overview', label: 'Visão geral', icon: <LayoutDashboard /> }] }, { id: 'operation', label: 'Operação', items: [{ id: 'production', label: 'Produção', icon: <Package /> }, { id: 'settings', label: 'Configurações', icon: <Settings /> }] }]
const options = [{ value: '', label: 'Todas as etapas' }, { value: 'costura', label: 'Em costura' }, { value: 'concluida', label: 'Concluída' }]

export function ComponentDemo({ name, notify }) {
  const [value, setValue] = useState('')
  const [checked, setChecked] = useState(false)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('overview')
  const [collapsed, setCollapsed] = useState(false)
  const action = () => notify('Interação local executada. Nenhum dado foi enviado.')
  const showModal = () => setOpen(true)
  const close = () => setOpen(false)
  switch (name) {
    case 'Button': return <div className="fio-demo-stack"><div className="fio-demo-row">{['primary', 'secondary', 'ghost', 'danger'].map(variant => <UI.Button key={variant} variant={variant} onClick={action}>{({ primary: 'Salvar', secondary: 'Cancelar', ghost: 'Voltar', danger: 'Descartar' })[variant]}</UI.Button>)}</div><div className="fio-demo-row"><UI.Button size="sm" onClick={action}>Compacto</UI.Button><UI.Button size="lg" leadingIcon={<Plus />} onClick={action}>Adicionar</UI.Button><UI.Button disabled>Indisponível</UI.Button><UI.Button loading>Salvando</UI.Button></div></div>
    case 'IconButton': return <div className="fio-demo-row"><UI.IconButton label="Abrir filtros" onClick={action}><SlidersHorizontal /></UI.IconButton><UI.IconButton label="Copiar referência" variant="secondary" onClick={action}><Copy /></UI.IconButton><UI.IconButton label="Descartar exemplo" variant="danger" onClick={action}><Trash2 /></UI.IconButton><UI.IconButton label="Notificações indisponíveis" disabled><Bell /></UI.IconButton></div>
    case 'ButtonGroup': return <UI.ButtonGroup label="Ações do exemplo"><UI.Button onClick={action}>Salvar</UI.Button><UI.Button variant="secondary" onClick={action}>Cancelar</UI.Button></UI.ButtonGroup>
    case 'FormField': return <div className="fio-demo-grid"><UI.FormField label="Referência" hint="Identificador usado pela sua empresa." required><UI.Input placeholder="R-195" /></UI.FormField><UI.FormField label="Código" error="Informe um código com pelo menos 3 caracteres."><UI.Input defaultValue="R" /></UI.FormField><UI.FormField label="Descrição" success="Formato do exemplo válido."><UI.Input defaultValue="Camisa Linho" /></UI.FormField></div>
    case 'Input': return <div className="fio-demo-grid"><UI.FormField label="Nome do produto"><UI.Input placeholder="Ex.: Camisa Linho" value={value} onChange={event => setValue(event.target.value)} /></UI.FormField><UI.FormField label="Referência somente leitura"><UI.Input readOnly value="R-195" /></UI.FormField><UI.FormField label="Campo desabilitado"><UI.Input disabled placeholder="Indisponível" /></UI.FormField></div>
    case 'PasswordInput': return <UI.FormField label="Senha de exemplo" hint="Campo demonstrativo. Não use uma senha real."><UI.PasswordInput autoComplete="off" /></UI.FormField>
    case 'Textarea': return <UI.FormField label="Observações" hint="Máximo de 500 caracteres."><UI.Textarea maxLength={500} placeholder="Descreva as orientações para esta remessa." /></UI.FormField>
    case 'Select': return <div className="fio-demo-grid"><UI.FormField label="Etapa"><UI.Select options={options} value={value} onChange={event => setValue(event.target.value)} /></UI.FormField><UI.FormField label="Cor indisponível"><UI.Select disabled options={[{ value: 'cru', label: 'Cru' }]} /></UI.FormField></div>
    case 'Checkbox': return <div className="fio-demo-stack"><UI.Checkbox label="Incluir observações" hint="A seleção é mantida apenas neste exemplo." checked={checked} onChange={event => setChecked(event.target.checked)} /><UI.Checkbox label="Opção indisponível" disabled defaultChecked /></div>
    case 'Radio': return <fieldset className="fio-demo-fieldset"><legend>Visualização preferida</legend><UI.Radio name="demo-view" value="list" label="Lista" defaultChecked /><UI.Radio name="demo-view" value="board" label="Quadro" /><UI.Radio name="demo-view" value="calendar" label="Calendário indisponível" disabled /></fieldset>
    case 'Switch': return <div className="fio-demo-stack"><UI.Switch label="Mostrar remessas concluídas" checked={checked} onChange={event => setChecked(event.target.checked)} /><UI.Switch label="Preferência indisponível" disabled /></div>
    case 'SearchInput': return <div className="fio-demo-stack"><UI.SearchInput aria-label="Buscar produto no exemplo" placeholder="Buscar produto" value={value} onValueChange={setValue} /><p className="fio-demo-caption" aria-live="polite">{value ? `${sampleRows.filter(row => row.product.toLowerCase().includes(value.toLowerCase())).length} produtos de exemplo encontrados.` : 'Digite para testar a busca local e o botão de limpar.'}</p></div>
    case 'Sidebar': return <div className="fio-demo-sidebar"><UI.Sidebar embedded companyName="Empresa exemplo" groups={sampleGroups} activeId={active} onSelect={setActive} collapsed={collapsed} onCollapsedChange={setCollapsed} footer={!collapsed && <UI.Avatar name="Pessoa exemplo" />} /></div>
    case 'Topbar': return <UI.Topbar title="Produção" breadcrumb={<UI.Breadcrumb label="Contexto do exemplo de Topbar" items={[{ label: 'Operação' }, { label: 'Remessas' }]} />} actions={<UI.Avatar name="Pessoa exemplo" />} />
    case 'Breadcrumb': return <UI.Breadcrumb items={[{ label: 'Biblioteca', href: '#navegacao' }, { label: 'Navegação' }, { label: 'Exemplo' }]} />
    case 'Tabs': return <UI.Tabs label="Detalhes da remessa" items={[{ id: 'details', label: 'Detalhes', content: <p className="fio-demo-caption">Produto, quantidade e etapa da remessa.</p> }, { id: 'history', label: 'Histórico', content: <p className="fio-demo-caption">O painel foi alternado localmente.</p> }, { id: 'disabled', label: 'Indisponível', disabled: true }]} />
    case 'DropdownMenu': return <UI.DropdownMenu align="start" label="Ações do exemplo" items={[{ id: 'details', label: 'Ver detalhes', onSelect: action }, { id: 'copy', label: 'Copiar referência', icon: <Copy />, onSelect: action }, { id: 'disabled', label: 'Exportar indisponível', disabled: true }, { separator: true }, { id: 'discard', label: 'Descartar exemplo', icon: <Trash2 />, danger: true, onSelect: action }]} />
    case 'Pagination': return <UI.Pagination page={page} pageCount={5} onPageChange={setPage} />
    case 'Badge': return <div className="fio-demo-row"><UI.Badge tone="neutral">Rascunho</UI.Badge><UI.Badge tone="info">Em costura</UI.Badge><UI.Badge tone="success">Concluída</UI.Badge><UI.Badge tone="warning">Revisar prazo</UI.Badge><UI.Badge tone="danger">Erro no registro</UI.Badge></div>
    case 'Avatar': return <div className="fio-demo-row">{['sm', 'md', 'lg'].map(size => <UI.Avatar key={size} name="Pessoa exemplo" size={size} />)}<UI.Avatar /></div>
    case 'Card': return <UI.Card title="Produto" footer={<UI.Button variant="secondary" onClick={action}>Ver detalhes</UI.Button>}><p className="fio-demo-caption">Camisa Linho. Cor cru. Grade P a GG.</p></UI.Card>
    case 'MetricCard': return <div className="fio-demo-grid"><UI.MetricCard label="Peças em produção" value="640" detail="Dados demonstrativos" /><UI.MetricCard label="Remessas para conferência" value="3" detail="Contagem de exemplo" tone="warning" /></div>
    case 'Table': return <div className="fio-demo-stack"><UI.ButtonGroup label="Estado da tabela">{[['', 'Com dados'], ['empty', 'Vazia'], ['loading', 'Carregando']].map(([state, label]) => <UI.Button key={state} variant={value === state ? 'primary' : 'secondary'} onClick={() => setValue(state)}>{label}</UI.Button>)}</UI.ButtonGroup><UI.Table caption="Remessas demonstrativas" columns={sampleColumns} rows={value === 'empty' ? [] : sampleRows} loading={value === 'loading'} /></div>
    case 'Tooltip': return <div className="fio-demo-row"><UI.Tooltip content="Refine os registros por etapa e produto."><UI.IconButton label="Filtros do exemplo"><SlidersHorizontal /></UI.IconButton></UI.Tooltip><span className="fio-demo-caption">Use o mouse, Tab ou Escape.</span></div>
    case 'Divider': return <div><UI.Divider /><UI.Divider label="Informações adicionais" /></div>
    case 'Alert': return <div className="fio-demo-stack"><UI.Alert title="Prévia de interface">Este conteúdo usa dados sintéticos.</UI.Alert><UI.Alert tone="success" title="Formato válido">O exemplo passou pela validação local.</UI.Alert><UI.Alert tone="warning" title="Revise o prazo">A data do exemplo precisa ser conferida.</UI.Alert><UI.Alert tone="danger" title="Não foi possível carregar" role="alert" action={<UI.Button variant="secondary" onClick={action}>Tentar novamente</UI.Button>}>Não há serviço conectado nesta demonstração.</UI.Alert></div>
    case 'Toast': return <UI.Button variant="secondary" onClick={() => notify('Exemplo de notificação. Nenhuma operação no servidor.')}>Mostrar notificação</UI.Button>
    case 'Modal': return <><UI.Button variant="secondary" onClick={showModal}>Abrir diálogo</UI.Button><UI.Modal open={open} onClose={close} title="Detalhes da remessa" description="Prévia sem integração com serviços." footer={<UI.Button onClick={close}>Concluir leitura</UI.Button>}><UI.FormField label="Referência demonstrativa"><UI.Input defaultValue="R-195" /></UI.FormField></UI.Modal></>
    case 'ConfirmDialog': return <><UI.Button variant="secondary" onClick={showModal}>Solicitar confirmação</UI.Button><UI.ConfirmDialog open={open} onClose={close} onConfirm={() => { close(); notify('Confirmação local. Nenhum registro foi alterado.') }} title="Descartar alterações do exemplo?" description="Esta demonstração não altera nem exclui registros." danger confirmLabel="Descartar exemplo" /></>
    case 'EmptyState': return <UI.EmptyState title="Nenhuma remessa encontrada" description="Experimente outra referência ou remova os filtros." icon={<Package />} action={<UI.Button variant="secondary" onClick={action}>Limpar filtros</UI.Button>} />
    case 'Skeleton': return <div className="fio-demo-stack" role="status" aria-label="Carregando exemplo"><UI.Skeleton width="40%" /><UI.Skeleton width="70%" /><UI.Skeleton height="80px" /></div>
    case 'Spinner': return <UI.Spinner label="Carregando exemplo" />
    case 'FilterBar': return <UI.FilterBar search={{ value, onValueChange: setValue, label: 'Buscar remessas no exemplo', placeholder: 'Buscar remessa' }} actions={<UI.Button variant="secondary" onClick={() => setValue('')}>Limpar</UI.Button>}><UI.Select aria-label="Filtrar etapa no exemplo" options={options} /></UI.FilterBar>
    case 'PageHeader': return <UI.PageHeader headingAs="h3" title="Produção" description="Organize as remessas e acompanhe cada etapa." breadcrumb={<UI.Breadcrumb items={[{ label: 'Operação' }, { label: 'Produção' }]} />} actions={<UI.Button leadingIcon={<Plus />} onClick={action}>Nova remessa</UI.Button>} />
    case 'KanbanColumn': return <div className="fio-demo-grid"><UI.KanbanColumn title="Em costura" count={1}><UI.KanbanCard reference="R-195" title="Vestido Viscose Flora" meta={[{ label: 'Peças', value: 180 }]} /></UI.KanbanColumn><UI.KanbanColumn title="Conferência" count={0} /></div>
    case 'KanbanCard': return <div className="fio-demo-narrow"><UI.KanbanCard headingAs="h3" reference="R-195" title="Vestido Viscose Flora" status={{ tone: 'warning', label: 'Revisar prazo' }} meta={[{ label: 'Facção', value: 'Oficina exemplo' }, { label: 'Peças', value: 180 }]} actions={<UI.Button variant="ghost" size="sm" onClick={action}>Ver remessa</UI.Button>} /></div>
    case 'AppShell': return <UI.AppShell embedded sidebar={{ companyName: 'Empresa exemplo', groups: sampleGroups, activeId: active, onSelect: setActive }} topbar={{ title: 'Visão geral', actions: <UI.Avatar name="Pessoa exemplo" /> }}><UI.EmptyState title="Área de trabalho" description="Shell responsivo com navegação recolhível. As opções não abrem módulos reais." /></UI.AppShell>
    default: return null
  }
}
