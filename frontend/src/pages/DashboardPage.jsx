import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Boxes,
  CalendarDays,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Factory,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  Search,
  ShoppingBag,
  UsersRound,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { checkHealth } from '../services/health'
// Estilos globais do dashboard demonstrativo. Ficam aqui, e não em main.jsx,
// para não alcançarem Landing, Login e Design System.
import '../styles/dashboard.css'
import '../styles/dashboard-interactions.css'
import '../styles/dashboard-modules.css'
import '../styles/dashboard-demo.css'

const STORAGE_KEY = 'fio-dashboard-demo-orders'
const RESOURCE_STORAGE_KEY = 'fio-dashboard-demo-resources'

const navigation = [
  [LayoutDashboard, 'Visão geral'],
  [ShoppingBag, 'Pedidos'],
  [UsersRound, 'Clientes'],
  [Package, 'Produtos'],
  [Boxes, 'Estoque'],
  [Factory, 'Produção'],
  [CircleDollarSign, 'Financeiro'],
]

const metrics = [
  { label: 'Vendas hoje', value: 'R$ 4.280', trend: '+12,5%', positive: true, icon: ShoppingBag },
  { label: 'A receber', value: 'R$ 12.450', trend: '+8,2%', positive: true, icon: CircleDollarSign },
  { label: 'Produção ativa', value: '18 lotes', trend: '4 para hoje', positive: true, icon: Factory },
  { label: 'Estoque baixo', value: '8 itens', trend: 'Ver itens', positive: false, icon: Boxes },
]

const salesBars = [42, 59, 48, 78, 66, 91, 76]

const production = [
  ['Lote #0251', 'Vestido Aurora · 32 peças', 'Em costura', 'Ateliê Dany', 'amber'],
  ['Lote #0248', 'Conjunto Lume · 20 peças', 'Revisão', 'Maria Costura', 'violet'],
  ['Lote #0244', 'Blusa Íris · 48 peças', 'Pronto', 'Ateliê Jô', 'green'],
]

const activities = [
  ['Pedido #1048 foi pago', 'há 8 min', 'payment'],
  ['Lote #0251 avançou para costura', 'há 24 min', 'production'],
  ['Estoque de Tecido Linho atualizado', 'há 1 h', 'inventory'],
  ['Novo cliente: Loja Solar', 'há 2 h', 'customer'],
]

const baseOrders = [
  { id: '#1048', client: 'Loja Mimo', date: '16 set', value: 1850, status: 'Pago', product: 'Vestido Aurora', quantity: 8 },
  { id: '#1047', client: 'Boutique Solar', date: '15 set', value: 2120, status: 'A receber', product: 'Conjunto Lume', quantity: 10 },
  { id: '#1046', client: 'Moda Viva', date: '14 set', value: 2450, status: 'Em produção', product: 'Blusa Íris', quantity: 20 },
]

const periodOptions = {
  week: { label: 'Esta semana', sales: 18760, change: '18,4%', bars: salesBars },
  month: { label: 'Este mês', sales: 64820, change: '12,1%', bars: [55, 72, 63, 81, 74, 91, 86] },
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(value)
}

function parseCurrency(value) {
  const normalized = value.replace(/[^\d,]/g, '').replace(',', '.')
  return Number(normalized) || 0
}

const ROLE_LABELS = {
  owner: 'Proprietário',
  admin: 'Administrador',
  member: 'Equipe',
}

function getInitials(value) {
  const words = String(value || 'Fio')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)

  if (!words.length) return 'FI'
  return words.map((word) => word[0]).join('').toUpperCase()
}

function getFirstName(value) {
  const source = String(value || '').trim()
  if (!source) return 'você'
  const first = source.includes('@') ? source.split('@')[0] : source.split(/\s+/)[0]
  return first || 'você'
}

function loadDemoOrders() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY)) || []
  } catch {
    return []
  }
}

function loadDemoResources() {
  try {
    return JSON.parse(window.localStorage.getItem(RESOURCE_STORAGE_KEY)) || { Clientes: [], Produtos: [], Estoque: [], Produção: [], Financeiro: [] }
  } catch {
    return { Clientes: [], Produtos: [], Estoque: [], Produção: [], Financeiro: [] }
  }
}

export function DashboardPage() {
  // Estado temporário da demonstração. Quando a API entrar, mantenha a mesma
  // interface e troque apenas os carregamentos e salvamentos abaixo.
  const { user, logout } = useAuth()
  console.log(user)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeItem, setActiveItem] = useState('Visão geral')
  const [isOrderOpen, setIsOrderOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [period, setPeriod] = useState('week')
  const [orders, setOrders] = useState(loadDemoOrders)
  const [activityFeed, setActivityFeed] = useState(activities)
  const [search, setSearch] = useState('')
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [resourceDialog, setResourceDialog] = useState(null)
  const [resources, setResources] = useState(loadDemoResources)
  const [orderClient, setOrderClient] = useState('')
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [apiStatus, setApiStatus] = useState('checking')
  const menuButtonRef = useRef(null)
  const profileMenuRef = useRef(null)

  const displayName = user?.full_name || user?.email || 'Sua conta'
  const organizationName = user?.organization?.name || 'Sua empresa'
  const roleLabel = /*ROLE_LABELS[user?.role]* <- a IA tinha feito isso, talvez usaremos no futuro*/ user?.role || 'Acesso'
  console.log(roleLabel)
  const firstName = getFirstName(user?.full_name || user?.email)

  /*PARTE DA DATA (feita por mim)*/
  const hoje = new Date();

  const dataFormatada = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long'
  }).format(hoje).toUpperCase();

  console.log(dataFormatada);

  const selectedPeriod = periodOptions[period]
  const orderTotal = orders.reduce((total, order) => total + order.value, 0)
  const dashboardMetrics = [
    { ...metrics[0], value: formatCurrency(4280 + orderTotal) },
    { ...metrics[1], value: formatCurrency(12450 + orderTotal) },
    ...metrics.slice(2),
  ]
  const productCatalog = useMemo(() => {
    const created = resources.Produtos.map((item) => ({
      name: item.name,
      category: item.category,
      price: parseCurrency(item.price),
      // Produtos cadastrados na demonstração também precisam refletir as
      // vendas feitas nesta sessão, assim como os produtos de exemplo.
      stock: Math.max(0, (Number(item.stock) || 0) - orders.filter((order) => order.product === item.name).reduce((total, order) => total + order.quantity, 0)),
    }))
    const defaults = moduleRecords.Produtos.map(([name, category, price, stock]) => ({
      name,
      category,
      price: parseCurrency(price),
      stock: Math.max(0, Number(stock.replace(/\D/g, '')) - orders.filter((order) => order.product === name).reduce((total, order) => total + order.quantity, 0)),
    }))
    return [...created, ...defaults]
  }, [orders, resources.Produtos])
  const allOrders = useMemo(() => [...orders.map((order) => ({ ...order, date: order.date || 'Hoje', status: order.status || 'Novo' })), ...baseOrders], [orders])
  const searchResults = useMemo(() => {
    const items = [
      ...[...resources.Clientes.map((item) => item.name), ...moduleRecords.Clientes.map((item) => item[0])].map((label) => ({ label, type: 'Cliente' })),
      ...productCatalog.map((item) => ({ label: item.name, type: 'Produto' })),
      ...[...resources.Estoque.map((item) => item.name), ...moduleRecords.Estoque.map((item) => item[0])].map((label) => ({ label, type: 'Estoque' })),
      ...allOrders.map((item) => ({ label: `Pedido ${item.id}`, type: 'Pedido' })),
    ]
    return items.filter((item) => item.label.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 5)
  }, [allOrders, productCatalog, resources, search])

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
  }, [orders])

  useEffect(() => {
    window.localStorage.setItem(RESOURCE_STORAGE_KEY, JSON.stringify(resources))
  }, [resources])

  // Fecha sobreposições pelo teclado. O menu devolve o foco ao botão que o abriu.
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key !== 'Escape') return

      if (isMenuOpen) {
        setIsMenuOpen(false)
        menuButtonRef.current?.focus()
      }

      setIsMobileSearchOpen(false)
      setIsNotificationsOpen(false)
      setIsProfileOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMenuOpen])

  useEffect(() => {
    if (!isProfileOpen) return undefined

    function handlePointerDown(event) {
      if (!profileMenuRef.current?.contains(event.target)) setIsProfileOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [isProfileOpen])

  useEffect(() => {
    const controller = new AbortController()

    checkHealth({ signal: controller.signal })
      .then(() => setApiStatus('online'))
      .catch((error) => {
        if (error.name !== 'AbortError') setApiStatus('offline')
      })

    return () => controller.abort()
  }, [])

  function handleLogout() {
    logout()
    window.location.replace('/login')
  }

  function selectNavigation(label) {
    setActiveItem(label)
    setIsMenuOpen(false)
  }

  function selectSearchItem(item) {
    setSearch('')
    setIsMobileSearchOpen(false)
    selectNavigation(item.type === 'Estoque' ? 'Estoque' : `${item.type}s`)
    setNotice(`${item.label} encontrado em ${item.type}s.`)
  }

  function openOrder(client = '') {
    setOrderClient(client)
    setIsOrderOpen(true)
  }

  function submitOrder(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const client = form.get('client').trim()
    const product = form.get('product')
    const quantity = Number(form.get('quantity')) || 1
    const value = parseCurrency(form.get('value'))

    const productData = productCatalog.find((item) => item.name === product)
    if (!productData || quantity > productData.stock) {
      setNotice(`Estoque insuficiente para ${product}. Disponível: ${productData?.stock ?? 0} unidade(s).`)
      return
    }

    if (!value) {
      setNotice('Informe um valor válido para criar o pedido.')
      return
    }

    const order = {
      id: `#${1050 + orders.length}`,
      client,
      value,
      product,
      quantity,
      date: 'Hoje',
      status: 'A receber',
    }

    setOrders((currentOrders) => [order, ...currentOrders])
    setActivityFeed((currentFeed) => [
      [`Pedido ${order.id} criado para ${client}`, 'agora', 'payment'],
      ...currentFeed,
    ])
    setIsOrderOpen(false)
    setOrderClient('')
    setNotice(`${order.id} criado para ${client}. Os dados ficam salvos neste navegador até a API entrar.`)
  }

  function submitResource(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const type = resourceDialog
    const entry = Object.fromEntries(form.entries())
    setResources((current) => {
      const next = { ...current, [type]: [{ ...entry, id: `${type}-${Date.now()}` }, ...current[type]] }
      if (type === 'Produtos') {
        next.Estoque = [{ id: `estoque-${Date.now()}`, name: entry.name, category: 'Produtos acabados', amount: `${entry.stock} un.`, minimum: '0 un.' }, ...current.Estoque]
      }
      if (type === 'Financeiro') next.Financeiro[0] = { ...next.Financeiro[0], amount: String(parseCurrency(entry.amount)), status: 'A receber' }
      return next
    })
    setResourceDialog(null)
    setNotice(`${type.slice(0, -1)} cadastrado(a) com sucesso. O dado está salvo neste navegador até a API entrar.`)
  }

  return (
    <main className="dashboard-page">
      {isMenuOpen && <button className="dashboard-menu-backdrop" type="button" aria-label="Fechar navegação" onClick={() => setIsMenuOpen(false)} />}

      <aside className={`dashboard-sidebar ${isMenuOpen ? 'is-open' : ''}`}>
        <a className="dashboard-brand" href="/">
          f<span>i</span>o
        </a>

        <nav id="dashboard-navigation" className="dashboard-nav" aria-label="Navegação do sistema">
          <p>GESTÃO</p>
          {navigation.map(([Icon, label]) => (
            <button
              className={activeItem === label ? 'is-active' : ''}
              key={label}
              onClick={() => selectNavigation(label)}
              type="button"
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-help">
          <span>✦</span>
          <strong>Precisa de ajuda?</strong>
          <p>Fale com a equipe da Secco.</p>
          <a href="https://wa.me/5581995718479" target="_blank" rel="noreferrer">
            Abrir WhatsApp →
          </a>
        </div>

        <div className="sidebar-company">
          <span>{getInitials(organizationName)}</span>
          <div>
            <b>{organizationName}</b>
            <small>{roleLabel}</small>
          </div>
          <ChevronDown size={15} />
        </div>
      </aside>

      <section className="dashboard-content">
        <header className="dashboard-topbar">
          <button ref={menuButtonRef} className="dashboard-menu-button" type="button" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label={isMenuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={isMenuOpen} aria-controls="dashboard-navigation">
            {isMenuOpen ? <X /> : <Menu />}
          </button>
          <div className="dashboard-search-wrap">
            <label className="dashboard-search">
              <Search size={18} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar clientes, pedidos ou produtos" />
              <kbd>⌘ K</kbd>
            </label>
            {search && <SearchResults items={searchResults} onSelect={selectSearchItem} />}
          </div>
          <div className="topbar-actions">
            <button className="dashboard-mobile-search-button" type="button" aria-label="Buscar no sistema" onClick={() => setIsMobileSearchOpen(true)}>
              <Search size={19} />
            </button>
            <div className="notification-wrap">
            <button className="notification-button" type="button" onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} aria-label="Notificações">
              <Bell size={19} />
              <i />
            </button>
            {isNotificationsOpen && <div className="notification-panel"><div><b>Notificações</b><button type="button" onClick={() => setIsNotificationsOpen(false)}><X size={14} /></button></div><p><strong>8 itens</strong> estão abaixo do estoque mínimo.</p><p><strong>Lote #0251</strong> precisa de revisão até amanhã.</p><a href="#estoque" onClick={() => setIsNotificationsOpen(false)}>Ver pendências →</a></div>}
            </div>
            <div className="profile-menu-wrap" ref={profileMenuRef}>
              <button
                className="profile-button"
                type="button"
                onClick={() => setIsProfileOpen((open) => !open)}
                aria-expanded={isProfileOpen}
                aria-controls="profile-menu"
              >
                <span>{getInitials(displayName)}</span>
                <div><b>{displayName}</b><small>{roleLabel}</small></div>
                <ChevronDown size={15} />
              </button>
              {isProfileOpen && (
                <div className="profile-menu" id="profile-menu">
                  <div className="profile-menu__identity">
                    <b>{organizationName}</b>
                    <small>{user?.email}</small>
                  </div>
                  <button className="profile-menu__logout" type="button" onClick={handleLogout}>
                    Sair
                  </button>
                </div>
              )}
            </div>
          </div>  
        </header>

        <div className="dashboard-main">
          <p className="dashboard-demo-note" role="note"><strong>Demonstração.</strong> Os dados de gestão são fictícios, ficam salvos apenas neste navegador e não estão integrados ao backend. O acesso usa a sessão real da API.</p>
          <p className={`dashboard-api-status dashboard-api-status--${apiStatus}`} role="status" aria-live="polite">
            <span className="dashboard-api-status__dot" aria-hidden="true" />
            {apiStatus === 'online' ? 'API conectada.' : apiStatus === 'offline' ? 'API indisponível.' : 'Verificando API…'}
          </p>
          {notice && <div className="dashboard-notice" role="status"><span>✓</span>{notice}<button type="button" onClick={() => setNotice('')} aria-label="Fechar aviso"><X size={15} /></button></div>}

          {activeItem === 'Visão geral' ? <>
          <div className="dashboard-intro">
            <div>
              <p id="data">{dataFormatada}</p>
              <h1>Bom dia, {firstName} <span>✦</span></h1>
              <small>Acompanhe o que importa para a sua operação hoje.</small>
            </div>
            <button className="new-order-button" type="button" onClick={() => openOrder()}>
              <Plus size={18} /> Novo pedido
            </button>
          </div>

          <section className="metric-grid" aria-label="Indicadores de hoje">
            {dashboardMetrics.map(({ label, value, trend, positive, icon: Icon }) => (
              <article className="dashboard-metric" key={label}>
                <div className="metric-icon"><Icon size={19} /></div>
                <p>{label}</p>
                <strong>{value}</strong>
                <span className={positive ? 'positive' : 'attention'}>{positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{trend}</span>
              </article>
            ))}
          </section>

          <section className="dashboard-grid dashboard-grid--wide">
            <article className="dashboard-card sales-card">
              <div className="card-heading"><div><p>DESEMPENHO</p><h2>Vendas da semana</h2></div><label className="period-select"><select value={period} onChange={(event) => setPeriod(event.target.value)}><option value="week">Esta semana</option><option value="month">Este mês</option></select><ChevronDown size={14} /></label></div>
              <div className="sales-summary"><strong>{formatCurrency(selectedPeriod.sales + orderTotal)}</strong><span><ArrowUpRight size={14} /> {selectedPeriod.change} <small>vs. período anterior</small></span></div>
              <div className="sales-chart" aria-label="Gráfico de vendas da semana">
                <div className="chart-lines" />
                <div className="chart-bars">{selectedPeriod.bars.map((height, index) => <div key={index}><i className={index === 5 ? 'is-highlighted' : ''} style={{ height: `${height}%` }} /><span>{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][index]}</span></div>)}</div>
              </div>
            </article>

            <article className="dashboard-card receiving-card">
              <div className="card-heading"><div><p>PRÓXIMOS 7 DIAS</p><h2>A receber</h2></div><CircleDollarSign size={20} /></div>
              <strong>R$ 6.420</strong>
              <div className="receiving-list"><div><span className="avatar avatar--peach">LM</span><p>Loja Mimo <small>Hoje · R$ 1.850</small></p><b>Hoje</b></div><div><span className="avatar avatar--green">BS</span><p>Boutique Solar <small>Amanhã · R$ 2.120</small></p><b>Amanhã</b></div><div><span className="avatar avatar--lilac">MV</span><p>Moda Viva <small>18 set · R$ 2.450</small></p><b>18 set</b></div></div>
              <button className="card-link" type="button" onClick={() => selectNavigation('Financeiro')}>Ver financeiro <ArrowRight size={14} /></button>
            </article>
          </section>

          <section className="dashboard-grid dashboard-grid--split">
            <article className="dashboard-card production-card"><div className="card-heading"><div><p>ACOMPANHAMENTO</p><h2>Produção</h2></div><button className="card-link" type="button" onClick={() => selectNavigation('Produção')}>Ver todos <ArrowRight size={14} /></button></div><div className="production-list">{production.map(([lot, description, status, provider, tone]) => <div className="production-row" key={lot}><span className={`production-dot production-dot--${tone}`} /><div><b>{lot}</b><small>{description}</small></div><p>{provider}</p><em className={`status-pill status-pill--${tone}`}>{status}</em></div>)}</div></article>
            <article className="dashboard-card stock-card" id="estoque"><div className="card-heading"><div><p>ATENÇÃO NECESSÁRIA</p><h2>Estoque baixo</h2></div><button className="card-link" type="button" onClick={() => selectNavigation('Estoque')}>Ver estoque <ArrowRight size={14} /></button></div><div className="stock-alert"><div><span className="stock-swatch stock-swatch--beige" /><p><b>Tecido Linho Natural</b><small>Restam 18 kg · mínimo: 30 kg</small></p><i>60%</i></div><div><span className="stock-swatch stock-swatch--black" /><p><b>Zíper invisível preto</b><small>Restam 86 un. · mínimo: 120 un.</small></p><i>72%</i></div><div><span className="stock-swatch stock-swatch--orange" /><p><b>Tag Fio coleção verão</b><small>Restam 480 un. · mínimo: 1.000 un.</small></p><i>48%</i></div></div></article>
          </section>

          <section className="dashboard-grid dashboard-grid--split dashboard-grid--last">
            <article className="dashboard-card activity-card"><div className="card-heading"><div><p>EM TEMPO REAL</p><h2>Atividade recente</h2></div><ClipboardList size={19} /></div><div className="activity-list">{activityFeed.slice(0, 4).map(([text, time, type]) => <div key={`${text}-${time}`}><span className={`activity-icon activity-icon--${type}`}>✦</span><p>{text}<small>{time}</small></p></div>)}</div></article>
            <article className="dashboard-card calendar-card"><div><p>ORGANIZAÇÃO</p><h2>Seu dia em ordem.</h2><span>Você tem <b>4 tarefas</b> e <b>2 entregas</b> para acompanhar hoje.</span><button type="button" onClick={() => setNotice('Agenda demonstrativa. Ela será conectada ao módulo de pedidos e produção.')}>Abrir agenda <CalendarDays size={16} /></button></div><div className="calendar-art"><i /><i /><i /><i /><i /><i /><i /></div></article>
          </section>
          </> : <ModuleWorkspace module={activeItem} orders={allOrders} resources={resources} productCatalog={productCatalog} onNewOrder={openOrder} onOpenResource={setResourceDialog} onNotice={setNotice} />}
        </div>
      </section>

      {isOrderOpen && <OrderDialog onClose={() => { setIsOrderOpen(false); setOrderClient('') }} onSubmit={submitOrder} defaultClient={orderClient} clients={[...resources.Clientes.map((item) => item.name), ...moduleRecords.Clientes.map((item) => item[0])]} products={productCatalog} />}
      {resourceDialog && <ResourceDialog type={resourceDialog} onClose={() => setResourceDialog(null)} onSubmit={submitResource} />}
      {isMobileSearchOpen && <MobileSearchDialog query={search} results={searchResults} onClose={() => setIsMobileSearchOpen(false)} onQueryChange={setSearch} onSelect={selectSearchItem} />}
    </main>
  )
}

/* -------------------------------------------------------------------------- */
/* Busca: a mesma fonte de resultados atende desktop e celular.              */
/* -------------------------------------------------------------------------- */

function SearchResults({ items, onSelect }) {
  if (!items.length) return <div className="search-results"><p>Nenhum resultado encontrado.</p></div>

  return <div className="search-results">
    {items.map((item) => <button key={item.label} type="button" onClick={() => onSelect(item)}><span>{item.label}</span><small>{item.type}</small></button>)}
  </div>
}

function MobileSearchDialog({ query, results, onClose, onQueryChange, onSelect }) {
  return <section className="dashboard-mobile-search" role="dialog" aria-modal="true" aria-labelledby="mobile-search-title">
    <div className="dashboard-mobile-search__header">
      <h2 id="mobile-search-title">Buscar no sistema</h2>
      <button type="button" aria-label="Fechar busca" onClick={onClose}><X size={20} /></button>
    </div>

    <label className="dashboard-mobile-search__field">
      <Search size={18} aria-hidden="true" />
      <input autoFocus value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Clientes, pedidos ou produtos" />
    </label>

    {query && <SearchResults items={results} onSelect={onSelect} />}
    {!query && <p className="dashboard-mobile-search__hint">Digite para localizar clientes, pedidos, produtos ou insumos.</p>}
  </section>
}

const moduleRecords = {
  Clientes: [
    ['Loja Mimo', 'Recife, PE', '12 pedidos', 'R$ 18.420'],
    ['Boutique Solar', 'Caruaru, PE', '8 pedidos', 'R$ 12.850'],
    ['Moda Viva', 'Olinda, PE', '6 pedidos', 'R$ 9.240'],
    ['Ateliê Nuvem', 'Recife, PE', '4 pedidos', 'R$ 6.780'],
  ],
  Produtos: [
    ['Vestido Aurora', 'Vestidos', 'R$ 289,00', '32 un.'],
    ['Conjunto Lume', 'Conjuntos', 'R$ 239,00', '20 un.'],
    ['Blusa Íris', 'Blusas', 'R$ 119,00', '48 un.'],
    ['Saia Brisa', 'Saias', 'R$ 159,00', '14 un.'],
  ],
  Estoque: [
    ['Tecido Linho Natural', 'Tecidos', '18 kg', 'Mínimo: 30 kg', 'Baixo'],
    ['Zíper invisível preto', 'Aviamentos', '86 un.', 'Mínimo: 120 un.', 'Baixo'],
    ['Tag Fio coleção verão', 'Embalagens', '480 un.', 'Mínimo: 1.000 un.', 'Baixo'],
    ['Botão madrepérola', 'Aviamentos', '640 un.', 'Mínimo: 400 un.', 'Em dia'],
  ],
}

const productionColumns = [
  ['A enviar', ['Lote #0254', 'Saia Brisa · 24 peças']],
  ['Enviado', ['Lote #0256', 'Vestido Nara · 16 peças']],
  ['Em costura', ['Lote #0251', 'Vestido Aurora · 32 peças'], ['Lote #0253', 'Blusa Íris · 48 peças']],
  ['Pronto para coleta', ['Lote #0248', 'Conjunto Lume · 20 peças']],
  ['Conferência', ['Lote #0244', 'Blusa Íris · 48 peças']],
  ['Concluído'],
]

function ModuleWorkspace({ module, orders, resources, productCatalog, onNewOrder, onOpenResource, onNotice }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Todos')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [selectedLot, setSelectedLot] = useState(null)
  const normalizedQuery = query.trim().toLowerCase()
  const filterRows = (rows) => rows.filter((row) => row.join(' ').toLowerCase().includes(normalizedQuery))

  if (module === 'Pedidos') {
    /*
     * Contrato temporário de pedido.
     * A integração deve entregar estes campos com IDs estáveis, valores numéricos
     * e datas ISO. A formatação continua na interface, não no backend.
     */
    const visibleOrders = orders
      .filter((order) => Object.values(order).join(' ').toLowerCase().includes(normalizedQuery))
      .filter((order) => status === 'Todos' || order.status === status)
    const visibleValue = visibleOrders.reduce((total, order) => total + order.value, 0)
    const pendingOrders = visibleOrders.filter((order) => order.status !== 'Pago').length

    return <ModuleShell eyebrow="VENDAS" title="Pedidos" description="Acompanhe cada venda do orçamento à entrega." action="Novo pedido" onAction={onNewOrder}>
      <ModuleControls query={query} setQuery={setQuery} status={status} setStatus={setStatus} options={['Todos', 'Novo', 'Pago', 'A receber', 'Em produção']} />
      <section className="order-summary" aria-label="Resumo dos pedidos filtrados">
        <article><span>Pedidos encontrados</span><strong>{visibleOrders.length}</strong></article>
        <article><span>Valor no período</span><strong>{formatCurrency(visibleValue)}</strong></article>
        <article><span>Precisam de acompanhamento</span><strong>{pendingOrders}</strong></article>
      </section>
      <article className="module-card module-card--orders">
        <div className="module-table">
          <div className="module-row module-row--head"><span>Pedido e cliente</span><span>Data</span><span>Valor</span><span>Status</span></div>
          {visibleOrders.length
            ? visibleOrders.map((order) => <OrderRow key={order.id} order={order} onSelect={setSelectedOrder} />)
            : <EmptyState text="Nenhum pedido encontrado com estes filtros." />}
        </div>
      </article>
      {selectedOrder && <OrderDetailsDialog order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
    </ModuleShell>
  }

  if (module === 'Clientes' || module === 'Produtos') {
    const newRows = module === 'Clientes'
      ? resources.Clientes.map((item) => {
        const clientOrders = orders.filter((order) => order.client === item.name)
        return [item.name, item.city, `${clientOrders.length} pedido${clientOrders.length === 1 ? '' : 's'}`, formatCurrency(clientOrders.reduce((total, order) => total + order.value, 0))]
      })
      : productCatalog.map((item) => [item.name, item.category, formatCurrency(item.price), `${item.stock} un.`])
    const rows = filterRows(module === 'Clientes' ? [...newRows, ...moduleRecords.Clientes] : newRows)
    const labels = module === 'Clientes' ? ['Cliente', 'Localização', 'Histórico', 'Total comprado', 'Ação'] : ['Produto', 'Categoria', 'Preço', 'Disponível']
    return <ModuleShell eyebrow={module === 'Clientes' ? 'RELACIONAMENTO' : 'CATÁLOGO'} title={module} description={module === 'Clientes' ? 'Tenha a história de compra de cada cliente à mão.' : 'Organize o catálogo e acompanhe o saldo dos seus produtos.'} action={module === 'Clientes' ? 'Novo cliente' : 'Novo produto'} onAction={() => onOpenResource(module)}>
      <ModuleControls query={query} setQuery={setQuery} />
      <article className={`module-card ${module === 'Clientes' ? 'module-card--clients' : 'module-card--four'}`}><div className="module-table"><div className="module-row module-row--head">{labels.map((label) => <span key={label}>{label}</span>)}</div>{rows.length ? rows.map((row) => <div className="module-row" key={row[0]}><b>{row[0]}</b>{row.slice(1).map((cell) => <span key={cell}>{cell}</span>)}{module === 'Clientes' && <button className="client-order-button" type="button" onClick={() => onNewOrder(row[0])}>Criar pedido</button>}</div>) : <EmptyState text={`Nenhum ${module.toLowerCase().slice(0, -1)} encontrado.`} />}</div></article>
    </ModuleShell>
  }

  if (module === 'Estoque') {
    const newRows = resources.Estoque.map((item) => [item.name, item.category, item.amount, `Mínimo: ${item.minimum}`, 'Em dia'])
    const rows = filterRows([...newRows, ...moduleRecords.Estoque])
    return <ModuleShell eyebrow="SUPRIMENTOS" title="Estoque" description="Veja o que precisa ser reposto antes de parar a produção." action="Entrada de estoque" onAction={() => onOpenResource('Estoque')}>
      <ModuleControls query={query} setQuery={setQuery} status={status} setStatus={setStatus} options={['Todos', 'Baixo', 'Em dia']} />
      <article className="module-card"><div className="module-table"><div className="module-row module-row--head"><span>Item</span><span>Grupo</span><span>Saldo atual</span><span>Ponto de reposição</span><span>Situação</span></div>{rows.filter((row) => status === 'Todos' || row[4] === status).map((row) => <div className="module-row" key={row[0]}><b>{row[0]}</b>{row.slice(1, 4).map((cell) => <span key={cell}>{cell}</span>)}<em className={`module-status module-status--${row[4].toLowerCase().replaceAll(' ', '-')}`}>{row[4]}</em></div>)}</div></article>
    </ModuleShell>
  }

  if (module === 'Produção') {
    return <ModuleShell eyebrow="CHÃO DE FÁBRICA" title="Produção" description="Acompanhe o andamento dos lotes e priorize o que vence hoje." action="Novo lote" onAction={() => onOpenResource('Produção')}>
      <div className="kanban-board">{productionColumns.map(([stage, ...lots]) => { const createdLots = resources.Produção.filter((item) => item.stage === stage).map((item) => [item.lot, `${item.product} · ${item.quantity} peças`]); const items = [...createdLots, ...lots]; return <section className="kanban-column" key={stage}><header><b>{stage}</b><span>{items.length}</span></header>{items.map(([lot, description]) => <button type="button" className="kanban-card" key={lot} onClick={() => setSelectedLot({ lot, description, stage })}><strong>{lot}</strong><small>{description}</small><i>Ver detalhes →</i></button>)}</section> })}</div>
      {selectedLot && <LotDetailsDialog lot={selectedLot} onClose={() => setSelectedLot(null)} />}
    </ModuleShell>
  }

  const financialEntries = [...resources.Financeiro, ...orders.filter((order) => order.status !== 'Pago').map((order) => ({ id: order.id, description: order.client, dueDate: order.date, amount: order.value, type: 'Recebimento', status: order.status === 'Em produção' ? 'A receber' : order.status }))]
  const incoming = financialEntries.filter((entry) => entry.type === 'Recebimento').reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const expenses = financialEntries.filter((entry) => entry.type === 'Despesa').reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  return <ModuleShell eyebrow="FLUXO DE CAIXA" title="Financeiro" description="Entenda o que entra, o que sai e o que precisa de atenção." action="Novo lançamento" onAction={() => onOpenResource('Financeiro')}>
    <div className="finance-summary"><article><p>A receber</p><strong>{formatCurrency(incoming)}</strong><span>Lançamentos pendentes</span></article><article><p>Disponível hoje</p><strong>{formatCurrency(incoming - expenses)}</strong><span>Saldo demonstrativo</span></article><article><p>Despesas previstas</p><strong>{formatCurrency(expenses)}</strong><span>Lançamentos cadastrados</span></article></div>
    <article className="module-card"><div className="module-card-heading"><div><p>LANÇAMENTOS</p><h2>Contas a receber e a pagar</h2></div></div><div className="module-table"><div className="module-row module-row--head"><span>Descrição</span><span>Vencimento</span><span>Tipo</span><span>Valor</span><span>Status</span></div>{financialEntries.length ? financialEntries.map((entry) => <div className="module-row" key={entry.id}><b>{entry.description}</b><span>{entry.dueDate || 'Sem data'}</span><span>{entry.type}</span><span>{formatCurrency(parseCurrency(String(entry.amount)))}</span><em className={`module-status module-status--${entry.type === 'Despesa' ? 'baixo' : 'a-receber'}`}>{entry.type === 'Despesa' ? 'A pagar' : entry.status || 'A receber'}</em></div>) : <EmptyState text="Nenhum lançamento cadastrado." />}</div></article>
  </ModuleShell>
}

/* -------------------------------------------------------------------------- */
/* Pedidos: linha reutilizável e detalhe local.                                */
/* -------------------------------------------------------------------------- */

function OrderRow({ order, onSelect }) {
  const tone = order.status.replaceAll(' ', '-').toLowerCase()

  return <button className="module-row order-row" type="button" onClick={() => onSelect(order)} aria-label={`Abrir detalhes do pedido ${order.id}`}>
    <span className="order-identity" data-label="Pedido e cliente"><b>{order.id}</b><small>{order.client}</small></span>
    <span data-label="Data">{order.date}</span>
    <strong data-label="Valor">{formatCurrency(order.value)}</strong>
    <em data-label="Status" className={`module-status module-status--${tone}`}>{order.status}</em>
  </button>
}

function OrderDetailsDialog({ order, onClose }) {
  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}>
    <section className="dashboard-dialog order-details-dialog" role="dialog" aria-modal="true" aria-labelledby="order-details-title" onMouseDown={(event) => event.stopPropagation()}>
      <button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><X size={19} /></button>
      <p>DETALHES DO PEDIDO</p>
      <h2 id="order-details-title">{order.id}</h2>
      <span>Prévia local para validar a experiência. Ao integrar, estes dados virão do endpoint de pedidos.</span>

      <dl className="order-details-list">
        <div><dt>Cliente</dt><dd>{order.client}</dd></div>
        <div><dt>Status</dt><dd><em className={`module-status module-status--${order.status.replaceAll(' ', '-').toLowerCase()}`}>{order.status}</em></dd></div>
        <div><dt>Produto</dt><dd>{order.product || 'Produto não informado'}</dd></div>
        <div><dt>Quantidade</dt><dd>{order.quantity || 0} unidade(s)</dd></div>
        <div><dt>Data</dt><dd>{order.date}</dd></div>
        <div><dt>Valor</dt><dd>{formatCurrency(order.value)}</dd></div>
      </dl>

      <button className="new-order-button" type="button" onClick={onClose}>Voltar para pedidos</button>
    </section>
  </div>
}

function LotDetailsDialog({ lot, onClose }) {
  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog order-details-dialog" role="dialog" aria-modal="true" aria-labelledby="lot-details-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><X size={19} /></button><p>DETALHES DO LOTE</p><h2 id="lot-details-title">{lot.lot}</h2><span>Prévia local para validar o acompanhamento da produção.</span><dl className="order-details-list"><div><dt>Produto</dt><dd>{lot.description}</dd></div><div><dt>Etapa atual</dt><dd>{lot.stage}</dd></div><div><dt>Quantidade aprovada</dt><dd>A definir na integração</dd></div><div><dt>Perdas</dt><dd>0 peça</dd></div></dl><button className="new-order-button" type="button" onClick={onClose}>Voltar para produção</button></section></div>
}

function ModuleShell({ eyebrow, title, description, action, onAction, children }) {
  return <section className="module-workspace"><div className="module-heading"><div><p>{eyebrow}</p><h1>{title}</h1><span>{description}</span></div><button type="button" className="new-order-button" onClick={onAction}><Plus size={18} /> {action}</button></div>{children}</section>
}

function ModuleControls({ query, setQuery, status, setStatus, options }) {
  return <div className="module-controls"><label><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar nesta tela" /></label>{options && <select value={status} onChange={(event) => setStatus(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select>}</div>
}

function EmptyState({ text }) {
  return <div className="module-empty">{text}</div>
}

function ResourceDialog({ type, onClose, onSubmit }) {
  const content = {
    Clientes: { title: 'Novo cliente', text: 'Cadastre quem compra de você para usar nos pedidos.', fields: <><DialogField name="name" label="Nome ou empresa" placeholder="Ex.: Loja Mimo" /><DialogField name="city" label="Cidade" placeholder="Ex.: Recife, PE" /><DialogField name="phone" label="WhatsApp" placeholder="(81) 99999-9999" /></> },
    Produtos: { title: 'Novo produto', text: 'Inclua um produto no catálogo da sua operação.', fields: <><DialogField name="name" label="Nome do produto" placeholder="Ex.: Vestido Aurora" /><DialogField name="category" label="Categoria" placeholder="Ex.: Vestidos" /><DialogField name="price" label="Preço de venda" placeholder="Ex.: 289,00" /><DialogField name="stock" label="Quantidade inicial" type="number" placeholder="0" /></> },
    Estoque: { title: 'Entrada de estoque', text: 'Registre uma nova matéria-prima ou insumo.', fields: <><DialogField name="name" label="Item" placeholder="Ex.: Tecido Linho Natural" /><DialogField name="category" label="Grupo" placeholder="Ex.: Tecidos" /><DialogField name="amount" label="Quantidade recebida" placeholder="Ex.: 50 kg" /><DialogField name="minimum" label="Estoque mínimo" placeholder="Ex.: 30 kg" /></> },
    Produção: { title: 'Novo lote', text: 'Crie um lote para acompanhar o fluxo de produção.', fields: <><DialogField name="lot" label="Código do lote" placeholder="Ex.: Lote #0257" /><DialogField name="product" label="Produto" placeholder="Ex.: Vestido Aurora" /><DialogField name="quantity" label="Quantidade de peças" type="number" placeholder="0" /><label>Etapa inicial<select name="stage" defaultValue="A enviar"><option>A enviar</option><option>Enviado</option><option>Em costura</option><option>Pronto para coleta</option><option>Conferência</option><option>Concluído</option></select></label></> },
    Financeiro: { title: 'Novo lançamento', text: 'Registre um recebimento ou despesa para o seu controle.', fields: <><DialogField name="description" label="Descrição" placeholder="Ex.: Pedido Loja Mimo" /><DialogField name="dueDate" label="Vencimento" type="date" /><DialogField name="amount" label="Valor" placeholder="Ex.: 1.850,00" /><label>Tipo<select name="type" defaultValue="Recebimento"><option>Recebimento</option><option>Despesa</option></select></label></> },
  }[type]

  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar"><X size={19} /></button><p>CADASTRO</p><h2 id="resource-dialog-title">{content.title}</h2><span>{content.text} Os dados ficam salvos neste navegador até a API entrar.</span><form onSubmit={onSubmit}>{content.fields}<button className="new-order-button" type="submit">Salvar <ArrowRight size={17} /></button></form></section></div>
}

function DialogField({ name, label, type = 'text', placeholder }) {
  return <label>{label}<input name={name} type={type} placeholder={placeholder} required /></label>
}

function OrderDialog({ onClose, onSubmit, defaultClient, clients, products }) {
  const [productName, setProductName] = useState(products[0]?.name || '')
  const [quantity, setQuantity] = useState(1)
  const product = products.find((item) => item.name === productName)
  const available = product?.stock || 0
  const orderValue = (product?.price || 0) * quantity

  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog" role="dialog" aria-modal="true" aria-labelledby="new-order-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar"><X size={19} /></button><p>NOVO PEDIDO</p><h2 id="new-order-title">Registre uma venda.</h2><span>Selecione um cliente e um produto já cadastrados. O valor é calculado automaticamente conforme a quantidade.</span><form onSubmit={onSubmit}><label>Cliente<select name="client" defaultValue={defaultClient} required><option value="" disabled>Selecione um cliente</option>{clients.map((client) => <option key={client}>{client}</option>)}</select></label><label>Produto<select name="product" value={productName} onChange={(event) => { setProductName(event.target.value); setQuantity(1) }} required>{products.map((item) => <option key={item.name} value={item.name}>{item.name} · {item.stock} un.</option>)}</select></label><small className="stock-available">Disponível para venda: <b>{available} unidade(s)</b></small><label>Quantidade<input name="quantity" type="number" min="1" max={available} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(available, Number(event.target.value) || 1)))} required /></label><label>Valor do pedido<input name="value" value={formatCurrency(orderValue)} readOnly /></label><button className="new-order-button" type="submit" disabled={!available}>Criar pedido <ArrowRight size={17} /></button></form></section></div>
}
