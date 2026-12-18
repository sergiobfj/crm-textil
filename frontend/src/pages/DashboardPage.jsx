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
  MessageCircle,
  Package,
  Plus,
  Search,
  ShoppingBag,
  UsersRound,
  X,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { checkHealth } from '../services/health'
import { loadDashboardDemo, saveDashboardDemo } from '../services/dashboard-demo-repository'
// Estilos globais do dashboard demonstrativo. Ficam aqui, e não em main.jsx,
// para não alcançarem Landing, Login e Design System.
import '../styles/dashboard.css'
import '../styles/dashboard-interactions.css'
import '../styles/dashboard-modules.css'
import '../styles/dashboard-demo.css'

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
  ['Lote #0251', 'Vestido Aurora · 32 peças', 'Em produção', 'Ateliê Dany', 'amber'],
  ['Lote #0248', 'Conjunto Lume · 20 peças', 'Pronto para expedição', 'Maria Costura', 'violet'],
  ['Lote #0244', 'Blusa Íris · 48 peças', 'Em conferência', 'Ateliê Jô', 'green'],
]

const activities = [
  ['Pedido #1048 foi pago', 'há 8 min', 'payment'],
  ['Lote #0251 avançou para produção', 'há 24 min', 'production'],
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
  const hasCents = Math.abs(value % 1) > 0.001
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(value)
}

function parseCurrency(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0
  const text = String(value ?? '').trim().replace(/[^\d.,]/g, '')
  if (!text) return 0

  let normalized
  if (text.includes(',')) {
    // pt-BR: "1.850,50" → 1850.50
    normalized = text.replace(/\./g, '').replace(',', '.')
  } else if (/^\d{1,3}(\.\d{3})+$/.test(text)) {
    // milhar sem decimais: "R$ 1.850" → 1850
    normalized = text.replace(/\./g, '')
  } else {
    // decimal com ponto, como o valor salvo em lançamentos: "1850.5"
    normalized = text
  }
  return Number(normalized) || 0
}

function localDateISO(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseOrderDate(value) {
  if (!value) return null
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value
  const text = String(value).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const [year, month, day] = text.split('-').map(Number)
    return new Date(year, month - 1, day)
  }
  if (text.toLowerCase() === 'hoje') return new Date()
  const match = text.match(/^(\d{1,2})\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)$/i)
  if (!match) return null
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return new Date(new Date().getFullYear(), months.indexOf(match[2].toLowerCase()), Number(match[1]))
}

function formatOrderDate(value) {
  const date = parseOrderDate(value)
  if (!date) return value || 'Sem data'
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date).replace('.', '')
}

function normalizeDateISO(value) {
  const date = parseOrderDate(value)
  return date ? localDateISO(date) : ''
}

function startOfWeek(date) {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7))
  return result
}

function isPendingOrder(order) {
  return !['Pago', 'Cancelado', 'Estornado'].includes(String(order.status || '').trim())
}

function consumesStock(order) {
  return !['Cancelado', 'Estornado'].includes(String(order.status || '').trim())
}

function parseQuantity(text) {
  const match = String(text ?? '').match(/\d[\d.,]*\d|\d/)
  return match ? parseCurrency(match[0]) : 0
}

function getFinancialStatus(entry, referenceDate = new Date()) {
  const originalStatus = String(entry.status || '').trim()
  if (['Pago', 'Cancelado', 'Estornado'].includes(originalStatus)) return originalStatus

  // "Novo" é uma situação inicial do cadastro, não um status financeiro.
  const normalizedStatus = ['Novo', 'Em produção', 'Entregue'].includes(originalStatus)
    ? (entry.type === 'Despesa' ? 'A pagar' : 'A receber')
    : originalStatus || (entry.type === 'Despesa' ? 'A pagar' : 'A receber')

  const dueDate = parseOrderDate(entry.dueDate)
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
  if (dueDate && dueDate < today) return 'Vencido'
  return normalizedStatus
}

// Prazo padrão de pagamento (dias). Valor assumido: confirmar com o financeiro.
const DEFAULT_PAYMENT_TERM_DAYS = 30

function addDaysISO(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return localDateISO(date)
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

function hydrateStockMovements(saved, resources) {
  try {
    const current = Array.isArray(saved) ? saved : []
    // Versões anteriores guardavam movimentos dentro de cada item. Migra-os
    // uma única vez para o histórico central sem apagar os dados antigos.
    const legacy = (resources.Estoque || []).flatMap((item) => (item.movements || []).map((movement, index) => {
      const quantity = Number(movement.quantity) || 0
      const nextBalance = parseQuantity(item.amount)
      const type = movement.type || 'Entrada'
      const previousBalance = type === 'Entrada' ? Math.max(0, nextBalance - quantity) : nextBalance
      const moment = new Date(movement.date || item.updatedAt || item.createdAt || Date.now())
      return {
        id: movement.id || `legacy-stock-${item.id}-${index}`,
        createdAt: moment.toISOString(),
        date: localDateISO(moment),
        time: new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(moment),
        itemId: item.id,
        itemName: item.name,
        category: item.category || 'Geral',
        type,
        quantity,
        unit: movement.unit || getStockUnit(item),
        previousBalance,
        nextBalance,
        note: movement.note || '',
        responsible: movement.responsible || '',
      }
    }))
    const knownIds = new Set(current.map((movement) => movement.id))
    return [...current, ...legacy.filter((movement) => !knownIds.has(movement.id))]
  } catch {
    return []
  }
}

function getStockUnit(item, fallback = 'unidades') {
  return item?.unit || String(item?.amount || '').replace(/^\s*[\d.,]+\s*/, '').trim() || fallback
}

function createStockMovement({ item, type, quantity, previousBalance, note, responsible }) {
  const timestamp = new Date().toISOString()
  return {
    id: `stock-mov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: timestamp,
    date: localDateISO(new Date(timestamp)),
    time: new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp)),
    itemId: item.id,
    itemName: item.name,
    category: item.category || 'Geral',
    type,
    quantity,
    unit: getStockUnit(item),
    previousBalance,
    nextBalance: type === 'Entrada' || type === 'Ajuste positivo' ? previousBalance + quantity : previousBalance - quantity,
    note: String(note || '').trim(),
    responsible: responsible || '',
  }
}

function applyStockMovement(currentResources, payload) {
  const { mode, itemId, name, category, unit, quantity, correctBalance, minimum, note, responsible } = payload
  const stock = currentResources.Estoque || []
  const selected = stock.find((item) => String(item.id) === String(itemId))
  const normalizedName = String(name || '').trim()
  const existingByName = !selected && normalizedName
    ? stock.find((item) => String(item.name || '').trim().toLowerCase() === normalizedName.toLowerCase())
    : null
  const item = selected || existingByName
  const amount = Number(quantity)

  if (mode === 'Entrada' && !item && (!normalizedName || !Number.isFinite(amount) || amount <= 0)) {
    return { resources: currentResources, error: 'Informe um novo item e uma quantidade maior que zero.' }
  }
  if (!item && mode !== 'Entrada') return { resources: currentResources, error: 'Selecione um item de estoque.' }

  const baseItem = item || {
    id: `Estoque-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: normalizedName,
    category: String(category || 'Geral').trim() || 'Geral',
    unit: unit || 'unidades',
    minimum: `${Number(minimum) || 0} ${unit || 'unidades'}`,
  }
  const previousBalance = item ? parseQuantity(item.amount) : 0
  let movementType = mode
  let movementQuantity = amount

  if (mode === 'Ajuste') {
    const target = Number(correctBalance)
    if (!Number.isFinite(target) || target < 0) return { resources: currentResources, error: 'Informe um saldo correto igual ou maior que zero.' }
    if (target === previousBalance) return { resources: currentResources, error: 'O saldo informado é igual ao saldo atual. Nenhum ajuste foi feito.' }
    movementType = target > previousBalance ? 'Ajuste positivo' : 'Ajuste negativo'
    movementQuantity = Math.abs(target - previousBalance)
  } else if (!Number.isFinite(amount) || amount <= 0) {
    return { resources: currentResources, error: 'Informe uma quantidade maior que zero.' }
  }

  if (mode === 'Saída' && amount > previousBalance) {
    return { resources: currentResources, error: `Saldo insuficiente. Disponível: ${previousBalance} ${getStockUnit(baseItem)}.` }
  }

  const movement = createStockMovement({ item: baseItem, type: movementType, quantity: movementQuantity, previousBalance, note, responsible })
  const updatedItem = {
    ...baseItem,
    unit: getStockUnit(baseItem, unit || 'unidades'),
    amount: `${movement.nextBalance} ${getStockUnit(baseItem, unit || 'unidades')}`,
    minimum: minimum !== undefined && minimum !== '' ? `${Number(minimum) || 0} ${getStockUnit(baseItem, unit || 'unidades')}` : baseItem.minimum,
    updatedAt: movement.createdAt,
  }
  const nextStock = item
    ? stock.map((record) => String(record.id) === String(item.id) ? updatedItem : record)
    : [updatedItem, ...stock]
  return { resources: { ...currentResources, Estoque: nextStock }, movement }
}

export function DashboardPage() {
  // Estado temporário da demonstração. Quando a API entrar, mantenha a mesma
  // interface e troque apenas os carregamentos e salvamentos abaixo.
  const { user, logout } = useAuth()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [activeItem, setActiveItem] = useState('Visão geral')
  const [isOrderOpen, setIsOrderOpen] = useState(false)
  const [notice, setNotice] = useState('')
  const [period, setPeriod] = useState('week')
  const [initialDemo] = useState(loadDashboardDemo)
  const [orders, setOrders] = useState(initialDemo.orders)
  const [activityFeed, setActivityFeed] = useState(activities)
  const [search, setSearch] = useState('')
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [resourceDialog, setResourceDialog] = useState(null)
  const [resources, setResources] = useState(initialDemo.resources)
  const [stockMovements, setStockMovements] = useState(() => hydrateStockMovements(initialDemo.stockMovements, initialDemo.resources))
  const [paymentEvents, setPaymentEvents] = useState(initialDemo.payments)
  const [orderClient, setOrderClient] = useState('')
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isSidebarProfileOpen, setIsSidebarProfileOpen] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const [apiStatus, setApiStatus] = useState('checking')
  const menuButtonRef = useRef(null)
  const profileMenuRef = useRef(null)
  const notificationRef = useRef(null)
  const sidebarProfileRef = useRef(null)
  const helpRef = useRef(null)

  const displayName = user?.full_name || user?.email || 'Sua conta'
  const organizationName = user?.organization?.name || 'Sua empresa'
  const roleLabel = /*ROLE_LABELS[user?.role]* <- a IA tinha feito isso, talvez usaremos no futuro*/ user?.role || 'Acesso'
  const firstName = getFirstName(user?.full_name || user?.email)

  /*PARTE DA DATA (feita por mim)*/
  const hoje = new Date();

  const dataFormatada = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long'
  }).format(hoje).toUpperCase();

  const selectedPeriod = periodOptions[period]
  const productCatalog = useMemo(() => {
    const created = resources.Produtos.map((item) => ({
      name: item.name,
      category: item.category,
      price: parseCurrency(item.price),
      // Produtos cadastrados na demonstração também precisam refletir as
      // vendas feitas nesta sessão, assim como os produtos de exemplo.
      stock: Math.max(0, (Number(item.stock) || 0) - orders.filter((order) => consumesStock(order) && order.product === item.name).reduce((total, order) => total + order.quantity, 0)),
    }))
    return created
  }, [orders, resources.Produtos])
  const productionLots = useMemo(() => getProductionLots(resources), [resources])
  // Fonte temporária das pendências. Quando o backend entrar, basta substituir
  // esta derivação pelo contrato de notificações sem alterar o painel.
  const notificationItems = useMemo(() => {
    const lowStock = resources.Estoque.filter((item) => parseQuantity(item.amount) < parseQuantity(item.minimum))
    const pendingReview = productionLots.filter((item) => item.stage === 'Em conferência')
    return [
      ...(lowStock.length ? [{ id: 'low-stock', module: 'Estoque', title: `${lowStock.length} ${lowStock.length === 1 ? 'item está' : 'itens estão'}`, description: 'abaixo do estoque mínimo.' }] : []),
      ...pendingReview.map((lot) => ({ id: `review-${lot.lot}`, module: 'Produção', title: lot.lot, description: 'aguarda conferência.' })),
    ]
  }, [productionLots, resources.Estoque])
  const allOrders = useMemo(() => {
    const byId = new Map()
    for (const order of [...baseOrders, ...orders]) {
      byId.set(order.id, {
        ...order,
        value: Number(order.value) || 0,
        quantity: Number(order.quantity) || 0,
        date: order.date || 'Hoje',
        status: order.status || 'Novo',
      })
    }
    return [...byId.values()]
  }, [orders])

  const cashHistory = useMemo(() => {
    // O histórico de pedidos é derivado do próprio pedido pago. Assim, mesmo
    // que um evento de pagamento antigo não tenha sido persistido, o caixa não
    // perde o recebimento.
    const paymentByOrderId = new Map(
      paymentEvents
        .filter((event) => event.orderId && event.source !== 'Lançamento')
        .map((event) => [event.orderId, event])
    )

    const paidOrders = allOrders
      .filter((order) => order.status === 'Pago')
      .map((order) => {
        const event = paymentByOrderId.get(order.id)
        const paymentDate = normalizeDateISO(
          order.paidAt || event?.paymentDate || event?.paidAt || order.date
        )
        return {
          id: `pedido-pago-${order.id}`,
          orderId: order.id,
          description: `${order.id} · ${order.client}`,
          client: order.client,
          amount: order.value,
          type: 'Recebimento',
          paymentDate,
          dateEstimated: !order.paidAt && !event?.paymentDate && !event?.paidAt,
          source: 'Pedido',
        }
      })

    // Mantém eventos órfãos apenas se o pedido não estiver mais na coleção
    // carregada; evita duplicar um pedido que já foi derivado acima.
    const knownOrderIds = new Set(allOrders.map((order) => order.id))
    const orphanPaymentEvents = paymentEvents
      .filter((event) => event.orderId && !knownOrderIds.has(event.orderId) && event.source !== 'Lançamento')
      .map((event) => ({
        ...event,
        paymentDate: normalizeDateISO(event.paymentDate || event.paidAt),
        source: 'Pedido',
      }))

    const paidManualEntries = resources.Financeiro
      .filter((entry) => entry.status === 'Pago')
      .map((entry) => ({
        ...entry,
        description: entry.description || entry.name || 'Lançamento financeiro',
        paymentDate: normalizeDateISO(entry.paymentDate || entry.paidAt || entry.dueDate),
        dateEstimated: !entry.paymentDate && !entry.paidAt,
        source: 'Lançamento',
      }))

    return [...paidOrders, ...orphanPaymentEvents, ...paidManualEntries]
      .filter((entry) => entry.paymentDate)
  }, [allOrders, paymentEvents, resources.Financeiro])

  const financialEntries = useMemo(() => [
    ...resources.Financeiro,
    ...allOrders.filter(isPendingOrder).map((order) => ({
      id: `pedido-${order.id}`,
      description: `${order.id} · ${order.client}`,
      client: order.client,
      dueDate: order.dueDate || order.date,
      amount: order.value,
      type: 'Recebimento',
      status: order.status,
    })),
  ].map((entry) => ({ ...entry, status: getFinancialStatus(entry) })), [allOrders, resources.Financeiro])
  // Os indicadores da Visão geral usam as mesmas fontes do módulo Financeiro.
  // Assim, um pedido não pode aparecer simultaneamente como recebido e em aberto.
  const todayISO = localDateISO()
  const todayReceived = cashHistory
    .filter((entry) => entry.type === 'Recebimento' && entry.paymentDate === todayISO)
    .reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const openReceivables = financialEntries.filter((entry) =>
    entry.type === 'Recebimento' && !['Pago', 'Cancelado', 'Estornado'].includes(entry.status)
  )
  const openReceivablesTotal = openReceivables.reduce(
    (total, entry) => total + parseCurrency(String(entry.amount)), 0
  )
  const dashboardMetrics = [
    { ...metrics[0], value: formatCurrency(todayReceived), trend: 'Recebimentos confirmados hoje' },
    { ...metrics[1], value: formatCurrency(openReceivablesTotal), trend: 'Contas ainda em aberto' },
    ...metrics.slice(2),
  ]
  const periodStart = period === 'week'
    ? localDateISO(startOfWeek(new Date()))
    : `${todayISO.slice(0, 7)}-01`
  const periodSales = cashHistory
    .filter((entry) => entry.type === 'Recebimento' && entry.paymentDate >= periodStart && entry.paymentDate <= todayISO)
    .reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const nextSevenDays = new Date()
  nextSevenDays.setDate(nextSevenDays.getDate() + 7)
  const upcomingReceivables = openReceivables
    .map((entry) => ({ ...entry, parsedDueDate: parseOrderDate(entry.dueDate) }))
    .filter((entry) => entry.parsedDueDate && localDateISO(entry.parsedDueDate) >= todayISO && localDateISO(entry.parsedDueDate) <= localDateISO(nextSevenDays))
    .sort((a, b) => localDateISO(a.parsedDueDate).localeCompare(localDateISO(b.parsedDueDate)))
  const upcomingReceivablesTotal = upcomingReceivables.reduce(
    (total, entry) => total + parseCurrency(String(entry.amount)), 0
  )

  const searchResults = useMemo(() => {
    const items = [
      ...resources.Clientes.map((item) => item.name).map((label) => ({ label, type: 'Cliente' })),
      ...productCatalog.map((item) => ({ label: item.name, type: 'Produto' })),
      ...resources.Estoque.map((item) => item.name).map((label) => ({ label, type: 'Estoque' })),
      ...allOrders.map((item) => ({ label: `Pedido ${item.id}`, type: 'Pedido' })),
    ]
    return items.filter((item) => item.label.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 5)
  }, [allOrders, productCatalog, resources, search])

  useEffect(() => {
    saveDashboardDemo('orders', orders)
  }, [orders])

  useEffect(() => {
    saveDashboardDemo('resources', resources)
  }, [resources])

  useEffect(() => {
    saveDashboardDemo('stockMovements', stockMovements)
  }, [stockMovements])

  useEffect(() => {
    saveDashboardDemo('payments', paymentEvents)
  }, [paymentEvents])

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
      setIsSidebarProfileOpen(false)
      setIsHelpOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isMenuOpen])

  useEffect(() => {
    if (!isProfileOpen && !isNotificationsOpen && !isSidebarProfileOpen && !isHelpOpen) return undefined
    function handlePointerDown(event) {
      if (!profileMenuRef.current?.contains(event.target)) setIsProfileOpen(false)
      if (!notificationRef.current?.contains(event.target)) setIsNotificationsOpen(false)
      if (!sidebarProfileRef.current?.contains(event.target)) setIsSidebarProfileOpen(false)
      if (!helpRef.current?.contains(event.target)) setIsHelpOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('focusin', handlePointerDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('focusin', handlePointerDown)
    }
  }, [isHelpOpen, isNotificationsOpen, isProfileOpen, isSidebarProfileOpen])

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
    setIsNotificationsOpen(false)
    setIsProfileOpen(false)
    setIsSidebarProfileOpen(false)
    setIsHelpOpen(false)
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

function updateOrderStatus(orderId, nextStatus) {
    const currentOrder = allOrders.find((order) => order.id === orderId)
    if (!currentOrder || currentOrder.status === nextStatus) return
    const paidAt = nextStatus === 'Pago' ? localDateISO() : currentOrder.paidAt

    // Salva também alterações feitas nos pedidos de exemplo, usando o mesmo ID
    // para que o registro salvo substitua o original na coleção unificada.
    setOrders((currentOrders) => {
      const existing = currentOrders.find((order) => order.id === orderId)
      const updated = { ...(existing || currentOrder), status: nextStatus, paidAt: nextStatus === 'Pago' ? paidAt : undefined }
      return [updated, ...currentOrders.filter((order) => order.id !== orderId)]
    })
    setPaymentEvents((current) => nextStatus === 'Pago'
      ? [{
          id: `pagamento-${orderId}-${Date.now()}`,
          orderId,
          description: `${orderId} · ${currentOrder.client}`,
          client: currentOrder.client,
          amount: currentOrder.value,
          type: 'Recebimento',
          paymentDate: paidAt,
          source: 'Pedido',
        }, ...current.filter((event) => event.orderId !== orderId)]
      : current.filter((event) => event.orderId !== orderId))
    setActivityFeed((currentFeed) => [
      [`Pedido ${orderId}: status alterado para ${nextStatus}`, 'agora', 'payment'],
      ...currentFeed,
    ])
    setNotice(`Status do pedido ${orderId} atualizado para ${nextStatus}.`)
  }

function markFinancialEntryPaid(entryId) {
    const paidAt = localDateISO()
    const found = resources.Financeiro.some((item) => String(item.id) === String(entryId))
    if (!found) {
      setNotice('Não foi possível localizar este lançamento. Atualize a página e tente novamente.')
      return
    }
    setResources((current) => ({
      ...current,
      Financeiro: current.Financeiro.map((item) => String(item.id) === String(entryId)
        ? { ...item, status: 'Pago', paymentDate: paidAt, paidAt }
        : item),
    }))
    setNotice('Lançamento marcado como pago e incluído no fechamento de caixa.')
  }

  function updatePaymentDate(entry, nextDate) {
    if (!entry || !nextDate) return

    // Lançamentos manuais pertencem a resources.Financeiro, não a paymentEvents.
    if (entry.source === 'Lançamento' || String(entry.id).startsWith('Financeiro-')) {
      setResources((current) => ({
        ...current,
        Financeiro: current.Financeiro.map((item) => String(item.id) === String(entry.id)
          ? { ...item, paymentDate: nextDate, paidAt: nextDate }
          : item),
      }))
      // Remove cópias históricas eventualmente criadas por versões anteriores.
      setPaymentEvents((current) => current.filter((item) =>
        item.source !== 'Lançamento' && String(item.id || '') !== String(entry.id)
      ))
      setNotice(`Data do lançamento ${entry.description} corrigida para ${formatOrderDate(nextDate)}.`)
      return
    }

    const updatedEvent = {
      id: entry.id.startsWith('historico-') ? `pagamento-${entry.orderId}-${Date.now()}` : entry.id,
      orderId: entry.orderId,
      description: entry.description,
      client: entry.client,
      amount: entry.amount,
      type: entry.type || 'Recebimento',
      paymentDate: nextDate,
      source: entry.source || 'Pedido',
      dateEstimated: false,
    }
    setPaymentEvents((current) => [
      updatedEvent,
      ...current.filter((item) => entry.orderId ? item.orderId !== entry.orderId : item.id !== entry.id),
    ])
    if (entry.orderId) {
      setOrders((current) => {
        const existing = current.find((order) => order.id === entry.orderId)
        const base = existing || allOrders.find((order) => order.id === entry.orderId)
        if (!base) return current
        return [{ ...base, paidAt: nextDate }, ...current.filter((order) => order.id !== entry.orderId)]
      })
    }
    setNotice(`Data do recebimento de ${entry.description} corrigida para ${formatOrderDate(nextDate)}.`)
  }

  function submitOrder(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const client = form.get('client').trim()
    const product = form.get('product')
    const quantity = Number(form.get('quantity')) || 1
    const productData = productCatalog.find((item) => item.name === product)
    const value = Math.round((productData?.price || 0) * quantity * 100) / 100

    if (!productData || quantity > productData.stock) {
      setNotice(`Estoque insuficiente para ${product}. Disponível: ${productData?.stock ?? 0} unidade(s).`)
      return
    }

    if (!value) {
      setNotice('Informe um valor válido para criar o pedido.')
      return
    }

    const order = {
      id: `#${Math.max(1049, ...allOrders.map((item) => Number(String(item.id).replace(/\D/g, '')) || 0)) + 1}`,
      client,
      value,
      product,
      quantity,
      date: localDateISO(),
      dueDate: addDaysISO(DEFAULT_PAYMENT_TERM_DAYS),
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

  function adjustProductStock(product, operation, value) {
    const amount = Number(value)
    if (!Number.isFinite(amount) || (operation !== 'Ajustar' && amount <= 0) || (operation === 'Ajustar' && amount < 0)) {
      return 'Informe uma quantidade válida.'
    }
    const currentAvailable = Number(product.stock) || 0
    const nextAvailable = operation === 'Adicionar' ? currentAvailable + amount
      : operation === 'Retirar' ? currentAvailable - amount
        : amount
    if (nextAvailable < 0) return `Saldo insuficiente. Disponível: ${currentAvailable} unidade(s).`
    const consumed = allOrders.filter((order) => consumesStock(order) && order.product === product.name).reduce((total, order) => total + order.quantity, 0)
    setResources((current) => {
      const existing = current.Produtos.find((item) => String(item.name).trim().toLowerCase() === String(product.name).trim().toLowerCase())
      const updated = { ...(existing || {}), id: existing?.id || `Produtos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: product.name, category: product.category, price: existing?.price || String(product.price), stock: nextAvailable + consumed, updatedAt: new Date().toISOString() }
      return { ...current, Produtos: existing ? current.Produtos.map((item) => item.id === existing.id ? updated : item) : [updated, ...current.Produtos] }
    })
    setNotice(`Saldo de ${product.name} atualizado para ${nextAvailable} unidade(s).`)
    return ''
  }

  function moveLot(lotCode, nextStage) {
    if (!productionStages.includes(nextStage)) return
    const currentLot = getProductionLots(resources).find((item) => lotKey(item.lot) === lotKey(lotCode))
    if (!currentLot || currentLot.stage === nextStage) return

    const changedAt = new Date().toISOString()
    const updatedLot = {
      ...currentLot,
      stage: nextStage,
      updatedAt: changedAt,
      stageHistory: [...(currentLot.stageHistory || []), { from: currentLot.stage, to: nextStage, at: changedAt }],
    }
    setResources((current) => ({
      ...current,
      Produção: [updatedLot, ...(current.Produção || []).filter((item) => lotKey(item.lot) !== lotKey(lotCode))],
    }))
    setActivityFeed((currentFeed) => [
      [`${currentLot.lot} movido para ${nextStage}`, 'agora', 'production'],
      ...currentFeed,
    ])
    setNotice(`${currentLot.lot} movido para ${nextStage}.`)
  }

  function submitResource(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const type = resourceDialog
    const entry = Object.fromEntries(form.entries())
    const entryId = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    if (type === 'Produção') {
      entry.lot = String(entry.lot || '').trim()
      entry.product = String(entry.product || '').trim()
      entry.quantity = Number(entry.quantity)
      if (!entry.lot || !entry.product || !Number.isInteger(entry.quantity) || entry.quantity <= 0) {
        setNotice('Informe código, produto e uma quantidade inteira maior que zero para criar o lote.')
        return
      }
      if (productionLots.some((item) => lotKey(item.lot) === lotKey(entry.lot))) {
        setNotice(`Já existe um lote com o código ${entry.lot}.`)
        return
      }
      entry.stage = productionStages.includes(entry.stage) ? entry.stage : productionStages[0]
      entry.createdAt = new Date().toISOString()
      entry.stageHistory = [{ from: null, to: entry.stage, at: entry.createdAt }]
    }

    if (['Estoque', 'EstoqueSaida', 'EstoqueAjuste'].includes(type)) {
      const mode = type === 'EstoqueSaida' ? 'Saída' : type === 'EstoqueAjuste' ? 'Ajuste' : 'Entrada'
      const result = applyStockMovement(resources, {
        mode,
        itemId: entry.stockItemId === 'novo' ? '' : entry.stockItemId,
        name: entry.name,
        category: entry.category,
        unit: entry.unit,
        quantity: entry.amount,
        correctBalance: entry.correctBalance,
        minimum: entry.minimum,
        note: entry.note,
        responsible: displayName,
      })
      if (result.error) {
        setNotice(result.error)
        return
      }
      setResources(result.resources)
      setStockMovements((current) => [result.movement, ...current])
      setResourceDialog(null)
      setNotice('Movimentação registrada e saldo do estoque atualizado.')
      return
    }

    setResources((current) => {
      const next = { ...current }

      if (type === 'Produtos') {
        const productName = String(entry.name || '').trim()
        const existingProduct = current.Produtos.find((item) => String(item.name).trim().toLowerCase() === productName.toLowerCase())
        if (existingProduct) {
          next.Produtos = current.Produtos.map((item) => item.id === existingProduct.id
            ? { ...item, ...entry, id: item.id, stock: (Number(item.stock) || 0) + (Number(entry.stock) || 0) }
            : item)
        } else {
          next.Produtos = [{ ...entry, id: entryId, stock: Number(entry.stock) || 0 }, ...current.Produtos]
        }
        return next
      }

      next[type] = [{ ...entry, id: entryId }, ...current[type]]
      if (type === 'Financeiro') {
        next.Financeiro = [
          { ...entry, amount: String(parseCurrency(String(entry.amount))), status: entry.type === 'Despesa' ? 'A pagar' : 'A receber', id: entryId },
          ...current.Financeiro,
        ]
      }
      return next
    })

    setResourceDialog(null)
    setNotice(['Estoque', 'EstoqueSaida', 'EstoqueAjuste'].includes(type)
      ? 'Movimentação registrada e saldo do estoque atualizado.'
      : `${type.slice(0, -1)} cadastrado(a) com sucesso. Os dados ficam salvos neste navegador até a integração com a API.`)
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

        <div className="sidebar-profile-wrap" ref={sidebarProfileRef}>
          <button className="sidebar-company" type="button" onClick={() => { setIsSidebarProfileOpen((open) => !open); setIsNotificationsOpen(false); setIsProfileOpen(false) }} aria-expanded={isSidebarProfileOpen} aria-controls="sidebar-profile-menu">
            <span>{getInitials(displayName)}</span>
            <div>
              <b>{displayName}</b>
              <small>{roleLabel}</small>
            </div>
            <ChevronDown size={15} />
          </button>
          {isSidebarProfileOpen && <div className="sidebar-profile-menu" id="sidebar-profile-menu"><b>{displayName}</b><small>{user?.email}</small><small>{organizationName}</small><button type="button" onClick={handleLogout}>Sair</button></div>}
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
            <div className="notification-wrap" ref={notificationRef}>
            <button className="notification-button" type="button" onClick={() => { setIsNotificationsOpen((open) => !open); setIsProfileOpen(false); setIsSidebarProfileOpen(false) }} aria-label={notificationItems.length ? `Notificações: ${notificationItems.length} pendência(s)` : 'Notificações'} aria-expanded={isNotificationsOpen} aria-controls="notification-panel">
              <Bell size={19} />
              {notificationItems.length > 0 && <i />}
            </button>
            {isNotificationsOpen && <div className="notification-panel" id="notification-panel"><div><b>Notificações</b><button type="button" onClick={() => setIsNotificationsOpen(false)} aria-label="Fechar notificações"><X size={14} /></button></div>{notificationItems.length ? <>{notificationItems.map((item) => <button className="notification-panel__item" type="button" key={item.id} onClick={() => { selectNavigation(item.module); setIsNotificationsOpen(false) }}><strong>{item.title}</strong> {item.description}</button>)}<button className="notification-panel__link" type="button" onClick={() => { selectNavigation(notificationItems[0].module); setIsNotificationsOpen(false) }}>Ver pendências <ArrowRight size={13} /></button></> : <p>Nenhuma pendência no momento.</p>}</div>}
            </div>
            <div className="profile-menu-wrap" ref={profileMenuRef}>
              <button
                className="profile-button"
                type="button"
                onClick={() => { setIsProfileOpen((open) => !open); setIsNotificationsOpen(false); setIsSidebarProfileOpen(false) }}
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
              <div className="sales-summary"><strong>{formatCurrency(periodSales)}</strong><span><ArrowUpRight size={14} /> {selectedPeriod.change} <small>vs. período anterior</small></span></div>
              <div className="sales-chart" aria-label="Gráfico de vendas da semana">
                <div className="chart-lines" />
                <div className="chart-bars">{selectedPeriod.bars.map((height, index) => <div key={index}><i className={index === 5 ? 'is-highlighted' : ''} style={{ height: `${height}%` }} /><span>{['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][index]}</span></div>)}</div>
              </div>
            </article>

            <article className="dashboard-card receiving-card">
              <div className="card-heading"><div><p>PRÓXIMOS 7 DIAS</p><h2>A receber</h2></div><CircleDollarSign size={20} /></div>
              <strong>{formatCurrency(upcomingReceivablesTotal)}</strong>
              <div className="receiving-list">
                {upcomingReceivables.length ? upcomingReceivables.slice(0, 3).map((entry, index) => {
                  const initials = getInitials(entry.client || entry.description)
                  const tones = ['avatar--peach', 'avatar--green', 'avatar--lilac']
                  const dueLabel = localDateISO(entry.parsedDueDate) === todayISO
                    ? 'Hoje'
                    : formatOrderDate(entry.dueDate)
                  return <div key={entry.id}><span className={`avatar ${tones[index % tones.length]}`}>{initials}</span><p>{entry.client || entry.description}<small>{dueLabel} · {formatCurrency(parseCurrency(String(entry.amount)))}</small></p><b>{dueLabel}</b></div>
                }) : <p className="receiving-empty">Nenhum recebimento previsto para os próximos 7 dias.</p>}
              </div>
              <button className="card-link" type="button" onClick={() => selectNavigation('Financeiro')}>Ver financeiro <ArrowRight size={14} /></button>
            </article>
          </section>

          <section className="dashboard-grid dashboard-grid--split">
            <article className="dashboard-card production-card"><div className="card-heading"><div><p>ACOMPANHAMENTO</p><h2>Produção</h2></div><button className="card-link" type="button" onClick={() => selectNavigation('Produção')}>Ver todos <ArrowRight size={14} /></button></div><div className="production-list">{production.map(([lot, description, status, provider, tone]) => <div className="production-row" key={lot}><span className={`production-dot production-dot--${tone}`} /><div><b>{lot}</b><small>{description}</small></div><p>{provider}</p><em className={`status-pill status-pill--${tone}`}>{status}</em></div>)}</div></article>
            <article className="dashboard-card stock-card" id="estoque"><div className="card-heading"><div><p>ATENÇÃO NECESSÁRIA</p><h2>Estoque baixo</h2></div><button className="card-link" type="button" onClick={() => selectNavigation('Estoque')}>Ver estoque <ArrowRight size={14} /></button></div><div className="stock-alert"><div><span className="stock-swatch stock-swatch--beige" /><p><b>Tecido Linho Natural</b><small>Restam 18 kg · mínimo: 30 kg</small></p><i>60%</i></div><div><span className="stock-swatch stock-swatch--black" /><p><b>Zíper invisível preto</b><small>Restam 86 un. · mínimo: 120 un.</small></p><i>72%</i></div><div><span className="stock-swatch stock-swatch--orange" /><p><b>Tag Fio coleção verão</b><small>Restam 480 un. · mínimo: 1.000 un.</small></p><i>48%</i></div></div></article>
          </section>

          <section className="dashboard-grid dashboard-grid--split dashboard-grid--last">
            <article className="dashboard-card activity-card"><div className="card-heading"><div><p>EM TEMPO REAL</p><h2>Atividade recente</h2></div><ClipboardList size={19} /></div><div className="activity-list">{activityFeed.slice(0, 4).map(([text, time, type], index) => <div key={`${text}-${time}-${index}`}><span className={`activity-icon activity-icon--${type}`}>✦</span><p>{text}<small>{time}</small></p></div>)}</div></article>
            <article className="dashboard-card calendar-card"><div><p>ORGANIZAÇÃO</p><h2>Seu dia em ordem.</h2><span>Você tem <b>4 tarefas</b> e <b>2 entregas</b> para acompanhar hoje.</span><button type="button" onClick={() => setNotice('Agenda demonstrativa. Ela será conectada ao módulo de pedidos e produção.')}>Abrir agenda <CalendarDays size={16} /></button></div><div className="calendar-art"><i /><i /><i /><i /><i /><i /><i /></div></article>
          </section>
          </> : <ModuleWorkspace module={activeItem} orders={allOrders} resources={resources} productionLots={productionLots} stockMovements={stockMovements} financialEntries={financialEntries} cashHistory={cashHistory} productCatalog={productCatalog} onNewOrder={openOrder} onUpdateOrderStatus={updateOrderStatus} onUpdatePaymentDate={updatePaymentDate} onMarkFinancialEntryPaid={markFinancialEntryPaid} onAdjustProductStock={adjustProductStock} onMoveLot={moveLot} onOpenResource={setResourceDialog} />}
        </div>
      </section>

      <div className="help-fab-wrap" ref={helpRef}>
        {isHelpOpen && <div className="help-fab-menu" id="help-options" role="dialog" aria-label="Opções de ajuda"><b>Precisa de ajuda?</b><span>Fale com nossa equipe quando precisar.</span><a href="https://wa.me/5581995718479" target="_blank" rel="noreferrer"><MessageCircle size={16} /> Abrir WhatsApp</a><button type="button" onClick={() => { setNotice('A Central de ajuda será disponibilizada com a integração de suporte.'); setIsHelpOpen(false) }}>Central de ajuda</button></div>}
        <button className="help-fab" type="button" onClick={() => { setIsHelpOpen((open) => !open); setIsNotificationsOpen(false); setIsProfileOpen(false); setIsSidebarProfileOpen(false) }} aria-label="Abrir ajuda" aria-expanded={isHelpOpen} aria-controls="help-options">
          <MessageCircle size={22} />
        </button>
      </div>

      {isOrderOpen && <OrderDialog onClose={() => { setIsOrderOpen(false); setOrderClient('') }} onSubmit={submitOrder} defaultClient={orderClient} clients={resources.Clientes.map((item) => item.name)} products={productCatalog} />}
      {resourceDialog && <ResourceDialog type={resourceDialog} resources={resources} onClose={() => setResourceDialog(null)} onSubmit={submitResource} />}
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
    {items.map((item, index) => <button key={`${item.label}-${item.type}-${index}`} type="button" onClick={() => onSelect(item)}><span>{item.label}</span><small>{item.type}</small></button>)}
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

const productionStages = ['Planejamento', 'Aguardando envio à facção', 'Em produção', 'Em conferência', 'Pronto para expedição', 'Enviado ao cliente', 'Entregue', 'Cancelado']

const legacyProductionStages = {
  'A enviar': 'Aguardando envio à facção',
  Enviado: 'Em produção',
  'Em costura': 'Em produção',
  'Pronto para coleta': 'Pronto para expedição',
  Conferência: 'Em conferência',
  Concluído: 'Entregue',
}

function normalizeProductionStage(stage) {
  return legacyProductionStages[stage] || (productionStages.includes(stage) ? stage : 'Planejamento')
}

// Os lotes iniciais seguem o mesmo contrato dos lotes criados no formulário.
// Uma alteração salva uma cópia em resources.Produção, sem alterar o seed.
const productionSeed = [
  { lot: 'Lote #0254', product: 'Saia Brisa', quantity: 24, stage: 'Planejamento' },
  { lot: 'Lote #0256', product: 'Vestido Nara', quantity: 16, stage: 'Aguardando envio à facção' },
  { lot: 'Lote #0251', product: 'Vestido Aurora', quantity: 32, stage: 'Em produção' },
  { lot: 'Lote #0253', product: 'Blusa Íris', quantity: 48, stage: 'Em produção' },
  { lot: 'Lote #0248', product: 'Conjunto Lume', quantity: 20, stage: 'Pronto para expedição' },
  { lot: 'Lote #0244', product: 'Blusa Íris', quantity: 48, stage: 'Em conferência' },
]

function lotKey(lot) {
  return String(lot || '').trim().toLowerCase()
}

function getProductionLots(resources) {
  const saved = Array.isArray(resources.Produção) ? resources.Produção : []
  const savedByLot = new Map(saved.map((item) => [lotKey(item.lot), { ...item, stage: normalizeProductionStage(item.stage) }]))
  const seededKeys = new Set(productionSeed.map((item) => lotKey(item.lot)))
  return [
    ...productionSeed.map((item) => savedByLot.get(lotKey(item.lot)) || item),
    ...saved.filter((item) => !seededKeys.has(lotKey(item.lot))),
  ]
}

function ModuleWorkspace({ module, orders, resources, productionLots, stockMovements, financialEntries, cashHistory, productCatalog, onNewOrder, onUpdateOrderStatus, onUpdatePaymentDate, onMarkFinancialEntryPaid, onAdjustProductStock, onMoveLot, onOpenResource }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('Todos')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [selectedLot, setSelectedLot] = useState(null)
  const [draggedLot, setDraggedLot] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [cashMonth, setCashMonth] = useState(localDateISO().slice(0, 7))
  const [editingCashId, setEditingCashId] = useState(null)
  const [cashDateDraft, setCashDateDraft] = useState('')
  const [stockView, setStockView] = useState('overview')
  const [movementQuery, setMovementQuery] = useState('')
  const [movementType, setMovementType] = useState('Todos')
  const [movementCategory, setMovementCategory] = useState('Todas')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedMovement, setSelectedMovement] = useState(null)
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
    const visibleValue = visibleOrders
      .filter((order) => !['Cancelado', 'Estornado'].includes(order.status) || (status === 'Cancelado' && order.status === 'Cancelado'))
      .reduce((total, order) => total + order.value, 0)
    const pendingOrders = visibleOrders.filter(isPendingOrder).length

    return <ModuleShell eyebrow="VENDAS" title="Pedidos" description="Acompanhe cada venda do orçamento à entrega." action="Novo pedido" onAction={onNewOrder}>
      <ModuleControls query={query} setQuery={setQuery} status={status} setStatus={setStatus} options={['Todos', 'Novo', 'A receber', 'Em produção', 'Entregue', 'Pago', 'Cancelado']} />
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
      {selectedOrder && <OrderDetailsDialog order={selectedOrder} onClose={() => setSelectedOrder(null)} onUpdateStatus={(nextStatus) => { onUpdateOrderStatus(selectedOrder.id, nextStatus); setSelectedOrder((current) => current ? { ...current, status: nextStatus } : current) }} />}
    </ModuleShell>
  }

  if (module === 'Clientes' || module === 'Produtos') {
    const newRows = module === 'Clientes'
      ? resources.Clientes.map((item) => {
        const clientOrders = orders.filter((order) => order.client === item.name)
        return [item.name, item.city, `${clientOrders.length} pedido${clientOrders.length === 1 ? '' : 's'}`, formatCurrency(clientOrders.reduce((total, order) => total + order.value, 0))]
      })
      : productCatalog.map((item) => [item.name, item.category, formatCurrency(item.price), `${item.stock} un.`])
    const rows = filterRows(newRows)
    const labels = module === 'Clientes' ? ['Cliente', 'Localização', 'Histórico', 'Total comprado', 'Ação'] : ['Produto', 'Categoria', 'Preço', 'Disponível']
    return <ModuleShell eyebrow={module === 'Clientes' ? 'RELACIONAMENTO' : 'CATÁLOGO'} title={module} description={module === 'Clientes' ? 'Tenha a história de compra de cada cliente à mão.' : 'Organize o catálogo e acompanhe o saldo dos seus produtos.'} action={module === 'Clientes' ? 'Novo cliente' : 'Novo produto'} onAction={() => onOpenResource(module)}>
      <ModuleControls query={query} setQuery={setQuery} />
      <article className={`module-card ${module === 'Clientes' ? 'module-card--clients' : 'module-card--four'}`}><div className="module-table"><div className="module-row module-row--head">{labels.map((label) => <span key={label}>{label}</span>)}</div>{rows.length ? rows.map((row, rowIndex) => module === 'Produtos' ? <button className="module-row product-row" type="button" key={`${row.join('-')}-${rowIndex}`} onClick={() => setSelectedProduct(productCatalog.find((product) => product.name === row[0]))} aria-label={`Gerenciar produto ${row[0]}`}><b>{row[0]}</b>{row.slice(1).map((cell, cellIndex) => <span key={`${cell}-${cellIndex}`}>{cell}</span>)}</button> : <div className="module-row" key={`${row.join('-')}-${rowIndex}`}><b>{row[0]}</b>{row.slice(1).map((cell, cellIndex) => <span key={`${cell}-${cellIndex}`}>{cell}</span>)}<button className="client-order-button" type="button" onClick={() => onNewOrder(row[0])}>Criar pedido</button></div>) : <EmptyState text={`Nenhum ${module.toLowerCase().slice(0, -1)} encontrado.`} />}</div></article>
      {selectedProduct && <ProductDetailsDialog product={selectedProduct} onClose={() => setSelectedProduct(null)} onAdjust={onAdjustProductStock} />}
    </ModuleShell>
  }

  if (module === 'Estoque') {
    const newRows = resources.Estoque.map((item) => [item.name, item.category, item.amount, `Mínimo: ${item.minimum}`, parseQuantity(item.amount) < parseQuantity(item.minimum) ? 'Baixo' : 'Em dia'])
    const rows = filterRows(newRows)
    const categories = [...new Set(stockMovements.map((item) => item.category).filter(Boolean))]
    const visibleMovements = stockMovements.filter((item) => item.itemName.toLowerCase().includes(movementQuery.trim().toLowerCase()))
      .filter((item) => movementType === 'Todos' || item.type === movementType)
      .filter((item) => movementCategory === 'Todas' || item.category === movementCategory)
      .filter((item) => !startDate || item.date >= startDate)
      .filter((item) => !endDate || item.date <= endDate)
    const clearMovementFilters = () => { setMovementQuery(''); setMovementType('Todos'); setMovementCategory('Todas'); setStartDate(''); setEndDate('') }
    return <ModuleShell eyebrow="SUPRIMENTOS" title="Estoque" description="Controle saldos, entradas, saídas e ajustes sem perder o histórico." action="Registrar entrada" onAction={() => onOpenResource('Estoque')}>
      <div className="stock-actions"><button type="button" className="client-order-button" onClick={() => onOpenResource('EstoqueSaida')}>Registrar saída</button><button type="button" className="client-order-button" onClick={() => onOpenResource('EstoqueAjuste')}>Ajustar saldo</button></div>
      <div className="stock-tabs" role="tablist" aria-label="Visualização do estoque"><button type="button" role="tab" aria-selected={stockView === 'overview'} className={stockView === 'overview' ? 'is-active' : ''} onClick={() => setStockView('overview')}>Visão geral</button><button type="button" role="tab" aria-selected={stockView === 'history'} className={stockView === 'history' ? 'is-active' : ''} onClick={() => setStockView('history')}>Histórico <span>{stockMovements.length}</span></button></div>
      {stockView === 'overview' ? <><ModuleControls query={query} setQuery={setQuery} status={status} setStatus={setStatus} options={['Todos', 'Baixo', 'Em dia']} /><article className="module-card"><div className="module-table"><div className="module-row module-row--head"><span>Item</span><span>Grupo</span><span>Saldo atual</span><span>Ponto de reposição</span><span>Situação</span></div>{rows.filter((row) => status === 'Todos' || row[4] === status).map((row, rowIndex) => <div className="module-row" key={`${row.join('-')}-${rowIndex}`}><b>{row[0]}</b>{row.slice(1, 4).map((cell, cellIndex) => <span key={`${cell}-${cellIndex}`}>{cell}</span>)}<em className={`module-status module-status--${row[4].toLowerCase().replaceAll(' ', '-')}`}>{row[4]}</em></div>)}</div></article></> : <><div className="stock-history-filters"><label><Search size={16} /><input value={movementQuery} onChange={(event) => setMovementQuery(event.target.value)} placeholder="Buscar item" /></label><select value={movementType} onChange={(event) => setMovementType(event.target.value)}><option>Todos</option><option>Entrada</option><option>Saída</option><option>Ajuste positivo</option><option>Ajuste negativo</option></select><select value={movementCategory} onChange={(event) => setMovementCategory(event.target.value)}><option>Todas</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><label>De<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>Até<input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label><button type="button" className="client-order-button" onClick={clearMovementFilters}>Limpar filtros</button></div><article className="module-card"><div className="module-table stock-history-table"><div className="module-row module-row--head"><span>Data e hora</span><span>Item</span><span>Tipo</span><span>Quantidade</span><span>Saldo anterior</span><span>Saldo posterior</span><span>Observação</span></div>{visibleMovements.length ? visibleMovements.map((movement) => <button type="button" className="module-row stock-history-row" key={movement.id} onClick={() => setSelectedMovement(movement)}><span>{formatOrderDate(movement.date)}<small>{movement.time}</small></span><b>{movement.itemName}</b><em className={`stock-movement-type stock-movement-type--${movement.type.toLowerCase().replaceAll(' ', '-')}`}>{movement.type}</em><strong>{movement.quantity} {movement.unit}</strong><span>{movement.previousBalance} {movement.unit}</span><span>{movement.nextBalance} {movement.unit}</span><span>{movement.note || 'Sem observação'}</span></button>) : <EmptyState text="Nenhuma movimentação encontrada com estes filtros." />}</div></article>{selectedMovement && <StockMovementDetailsDialog movement={selectedMovement} onClose={() => setSelectedMovement(null)} />}</>}
    </ModuleShell>
  }

  if (module === 'Produção') {
    return <ModuleShell eyebrow="CHÃO DE FÁBRICA" title="Produção" description="Arraste um lote entre as etapas ou abra os detalhes para atualizar sua etapa." action="Novo lote" onAction={() => onOpenResource('Produção')}>
      <p className="kanban-help">Use arrastar e soltar para mover. No celular ou pelo teclado, abra o lote e escolha a nova etapa.</p>
      <div className="kanban-board">{productionStages.map((stage) => { const items = productionLots.filter((item) => item.stage === stage); return <section className={`kanban-column ${draggedLot ? 'is-drop-target' : ''}`} key={stage} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedLot) { onMoveLot(draggedLot.lot, stage); setSelectedLot((current) => current?.lot === draggedLot.lot ? { ...current, stage } : current) } setDraggedLot(null) }}><header><b>{stage}</b><span>{items.length}</span></header>{items.map((lot) => <button type="button" draggable className="kanban-card" key={lot.lot} onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', lot.lot); setDraggedLot(lot) }} onDragEnd={() => setDraggedLot(null)} onClick={() => setSelectedLot(lot)}><strong>{lot.lot}</strong><small>{lot.product} · {lot.quantity} peças</small><i>Ver detalhes e mover →</i></button>)}</section> })}</div>
      {selectedLot && <LotDetailsDialog lot={selectedLot} stages={productionStages} onClose={() => setSelectedLot(null)} onMove={(nextStage) => { onMoveLot(selectedLot.lot, nextStage); setSelectedLot((current) => current ? { ...current, stage: nextStage } : current) }} />}
    </ModuleShell>
  }

  const pendingEntries = financialEntries.filter((entry) => !['Pago', 'Cancelado', 'Estornado'].includes(entry.status))
  const pendingReceivables = pendingEntries.filter((entry) => entry.type === 'Recebimento')
  const overdueReceivables = pendingReceivables.filter((entry) => entry.status === 'Vencido')
  const onTimeReceivables = pendingReceivables.filter((entry) => entry.status !== 'Vencido')
  const onTimeReceivableTotal = onTimeReceivables.reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const overdueReceivableTotal = overdueReceivables.reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const totalOpenReceivables = pendingReceivables.reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const monthPayments = cashHistory.filter((entry) => String(entry.paymentDate || '').slice(0, 7) === cashMonth)
  const monthReceived = monthPayments.filter((entry) => entry.type === 'Recebimento').reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const monthExpenses = monthPayments.filter((entry) => entry.type === 'Despesa').reduce((total, entry) => total + parseCurrency(String(entry.amount)), 0)
  const monthNet = monthReceived - monthExpenses
  const monthOptions = Array.from({ length: 12 }, (_, index) => { const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - index); return { value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`, label: new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date) } })
  return <ModuleShell eyebrow="FLUXO DE CAIXA" title="Financeiro" description="Entenda o que entra, o que sai e o que precisa de atenção." action="Novo lançamento" onAction={() => onOpenResource('Financeiro')}>
    <div className="finance-summary"><article><p>A receber (no prazo)</p><strong>{formatCurrency(onTimeReceivableTotal)}</strong><span>Contas ainda dentro do vencimento</span></article><article><p>Vencido</p><strong>{formatCurrency(overdueReceivableTotal)}</strong><span>Contas que passaram do vencimento</span></article><article><p>Total em aberto</p><strong>{formatCurrency(totalOpenReceivables)}</strong><span>Total de recebimentos pendentes</span></article></div>
    <article className="module-card"><div className="module-card-heading"><div><p>LANÇAMENTOS</p><h2>Contas a receber e a pagar</h2></div></div><div className="module-table"><div className="module-row module-row--head"><span>Descrição</span><span>Vencimento</span><span>Tipo</span><span>Valor</span><span>Status / Ação</span></div>{financialEntries.length ? financialEntries.map((entry) => <div className="module-row" key={entry.id}><b>{entry.description}</b><span>{entry.dueDate ? formatOrderDate(entry.dueDate) : 'Sem data'}</span><span>{entry.type}</span><span>{formatCurrency(parseCurrency(String(entry.amount)))}</span><span className="finance-entry-actions"><em className={`module-status module-status--${entry.status.toLowerCase().replaceAll(' ', '-')}`}>{entry.status}</em>{String(entry.id).startsWith('Financeiro-') && entry.status !== 'Pago' && <button type="button" className="client-order-button" onClick={() => onMarkFinancialEntryPaid(entry.id)}>Marcar como pago</button>}</span></div>) : <EmptyState text="Nenhum lançamento cadastrado." />}</div></article>
    <section className="cash-close-section">
      <div className="cash-close-heading"><div><p>CONFERÊNCIA FINANCEIRA</p><h2>Fechamento de caixa</h2><span>Histórico dos valores efetivamente recebidos e pagos no mês.</span></div><label>Mês<select value={cashMonth} onChange={(event) => { setCashMonth(event.target.value); setEditingCashId(null); setCashDateDraft('') }}>{monthOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></div>
      <div className="cash-close-summary"><article><span>Total recebido</span><strong>{formatCurrency(monthReceived)}</strong></article><article><span>Total pago</span><strong>{formatCurrency(monthExpenses)}</strong></article><article><span>Saldo do mês</span><strong>{formatCurrency(monthNet)}</strong></article></div>
      <article className="module-card"><div className="module-card-heading"><div><p>MOVIMENTAÇÕES CONCLUÍDAS</p><h2>Histórico do mês</h2></div><span>{monthPayments.length} lançamento(s)</span></div><div className="module-table"><div className="module-row cash-history-row cash-history-head"><span>Data</span><span>Descrição</span><span>Tipo</span><span>Valor</span><span>Origem</span></div>{monthPayments.length ? [...monthPayments].sort((a, b) => String(b.paymentDate).localeCompare(String(a.paymentDate))) .map((entry) => { const rowKey = `${entry.source || 'movimento'}:${entry.id}`; return <div className="module-row cash-history-row" key={rowKey}><span>{formatOrderDate(entry.paymentDate)}{entry.dateEstimated && <small className="cash-date-estimated">Data estimada</small>}</span><b>{entry.description}</b><span>{entry.type}</span><strong>{formatCurrency(parseCurrency(String(entry.amount)))}</strong><span>{entry.source || 'Lançamento'}</span><span className="cash-history-actions">{editingCashId === rowKey ? <><input aria-label="Nova data do recebimento" max={localDateISO()} type="date" value={cashDateDraft} onChange={(event) => setCashDateDraft(event.target.value)} /><button type="button" onClick={() => { if (cashDateDraft) { onUpdatePaymentDate(entry, cashDateDraft); setEditingCashId(null); setCashDateDraft('') } }}>Salvar</button><button type="button" onClick={() => { setEditingCashId(null); setCashDateDraft('') }}>Cancelar</button></> : <button type="button" onClick={() => { setEditingCashId(rowKey); setCashDateDraft(entry.paymentDate) }}>Corrigir data</button>}</span></div> }) : <EmptyState text="Nenhuma movimentação concluída neste mês." />}</div></article>
    </section>
  </ModuleShell>
}

/* -------------------------------------------------------------------------- */
/* Pedidos: linha reutilizável e detalhe local.                                */
/* -------------------------------------------------------------------------- */

function OrderRow({ order, onSelect }) {
  const tone = order.status.replaceAll(' ', '-').toLowerCase()
  const parsedOrderDate = parseOrderDate(order.date)
  const orderDateLabel = parsedOrderDate && localDateISO(parsedOrderDate) === localDateISO()
    ? 'Hoje'
    : formatOrderDate(order.date)

  return <button className="module-row order-row" type="button" onClick={() => onSelect(order)} aria-label={`Abrir detalhes do pedido ${order.id}`}>
    <span className="order-identity" data-label="Pedido e cliente"><b>{order.id}</b><small>{order.client}</small></span>
    <span data-label="Data">{orderDateLabel}</span>
    <strong data-label="Valor">{formatCurrency(order.value)}</strong>
    <em data-label="Status" className={`module-status module-status--${tone}`}>{order.status}</em>
  </button>
}

function OrderDetailsDialog({ order, onClose, onUpdateStatus }) {
  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}>
    <section className="dashboard-dialog order-details-dialog" role="dialog" aria-modal="true" aria-labelledby="order-details-title" onMouseDown={(event) => event.stopPropagation()}>
      <button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><X size={19} /></button>
      <p>DETALHES DO PEDIDO</p>
      <h2 id="order-details-title">{order.id}</h2>
      <span>Prévia local para validar a experiência. Ao integrar, estes dados virão do endpoint de pedidos.</span>
      <dl className="order-details-list">
        <div><dt>Cliente</dt><dd>{order.client}</dd></div>
        <div className="order-status-editor"><dt>Status do pedido</dt><dd><select aria-label={`Alterar status do pedido ${order.id}`} value={order.status} onChange={(event) => onUpdateStatus(event.target.value)}><option value="Novo">Novo</option><option value="A receber">A receber</option><option value="Em produção">Em produção</option><option value="Entregue">Entregue</option><option value="Pago">Pago</option><option value="Cancelado">Cancelado</option></select></dd></div>
        <div><dt>Produto</dt><dd>{order.product || 'Produto não informado'}</dd></div>
        <div><dt>Quantidade</dt><dd>{order.quantity || 0} unidade(s)</dd></div>
        <div><dt>Data</dt><dd>{formatOrderDate(order.date)}</dd></div>
        <div><dt>Valor</dt><dd>{formatCurrency(order.value)}</dd></div>
      </dl>
      <button className="new-order-button" type="button" onClick={onClose}>Voltar para pedidos</button>
    </section>
  </div>
}

function LotDetailsDialog({ lot, stages, onClose, onMove }) {
  const [nextStage, setNextStage] = useState(lot.stage)
  const history = [...(lot.stageHistory || [])].reverse()
  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog order-details-dialog" role="dialog" aria-modal="true" aria-labelledby="lot-details-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><X size={19} /></button><p>DETALHES DO LOTE</p><h2 id="lot-details-title">{lot.lot}</h2><span>Atualize a etapa deste lote. A alteração fica salva neste navegador enquanto a integração não entra.</span><dl className="order-details-list"><div><dt>Produto</dt><dd>{lot.product}</dd></div><div><dt>Etapa atual</dt><dd>{lot.stage}</dd></div><div><dt>Quantidade aprovada</dt><dd>{lot.quantity} peça(s)</dd></div><div><dt>Última atualização</dt><dd>{lot.updatedAt ? formatOrderDate(lot.updatedAt.slice(0, 10)) : 'Ainda não movimentado'}</dd></div></dl><label className="lot-stage-editor">Nova etapa<select aria-label={`Alterar etapa do ${lot.lot}`} value={nextStage} onChange={(event) => setNextStage(event.target.value)}>{stages.map((stage) => <option key={stage}>{stage}</option>)}</select></label><button className="new-order-button" type="button" disabled={nextStage === lot.stage} onClick={() => onMove(nextStage)}>Salvar etapa <ArrowRight size={17} /></button>{history.length > 0 && <div className="lot-history"><b>Últimas movimentações</b>{history.slice(0, 3).map((item, index) => <small key={`${item.at}-${index}`}>{item.from ? `${item.from} para ${item.to}` : `Criado em ${item.to}`} · {formatOrderDate(item.at.slice(0, 10))}</small>)}</div>}<button className="dialog-link-button" type="button" onClick={onClose}>Voltar para produção</button></section></div>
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

function StockMovementDetailsDialog({ movement, onClose }) {
  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog order-details-dialog" role="dialog" aria-modal="true" aria-labelledby="stock-movement-details-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><X size={19} /></button><p>DETALHES DA MOVIMENTAÇÃO</p><h2 id="stock-movement-details-title">{movement.id}</h2><span>O histórico é somente leitura. Para corrigir um saldo, registre um novo ajuste.</span><dl className="order-details-list"><div><dt>Item</dt><dd>{movement.itemName}</dd></div><div><dt>Categoria</dt><dd>{movement.category}</dd></div><div><dt>Data e horário</dt><dd>{formatOrderDate(movement.date)} às {movement.time}</dd></div><div><dt>Tipo</dt><dd>{movement.type}</dd></div><div><dt>Quantidade</dt><dd>{movement.quantity} {movement.unit}</dd></div><div><dt>Saldo anterior</dt><dd>{movement.previousBalance} {movement.unit}</dd></div><div><dt>Saldo posterior</dt><dd>{movement.nextBalance} {movement.unit}</dd></div><div><dt>Responsável</dt><dd>{movement.responsible || 'Não informado'}</dd></div><div><dt>Observação</dt><dd>{movement.note || 'Sem observação'}</dd></div></dl><button className="new-order-button" type="button" onClick={onClose}>Fechar</button></section></div>
}

function ProductDetailsDialog({ product, onClose, onAdjust }) {
  const [operation, setOperation] = useState('Adicionar')
  const [quantity, setQuantity] = useState('')
  const [error, setError] = useState('')
  const submit = (event) => {
    event.preventDefault()
    const result = onAdjust(product, operation, quantity)
    if (result) { setError(result); return }
    onClose()
  }
  const label = operation === 'Adicionar' ? 'Quantidade a adicionar' : operation === 'Retirar' ? 'Quantidade a retirar' : 'Novo saldo disponível'
  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog order-details-dialog" role="dialog" aria-modal="true" aria-labelledby="product-details-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar detalhes"><X size={19} /></button><p>PRODUTO ACABADO</p><h2 id="product-details-title">{product.name}</h2><span>Altere o saldo disponível sem alterar os pedidos já registrados.</span><dl className="order-details-list"><div><dt>Categoria</dt><dd>{product.category || 'Sem categoria'}</dd></div><div><dt>Preço de venda</dt><dd>{formatCurrency(product.price || 0)}</dd></div><div><dt>Disponível agora</dt><dd>{product.stock || 0} unidade(s)</dd></div></dl><form onSubmit={submit}><label>Operação<select value={operation} onChange={(event) => { setOperation(event.target.value); setError('') }}><option>Adicionar</option><option>Retirar</option><option>Ajustar</option></select></label><label className="product-quantity-control"><span>{label}</span><input aria-label={label} type="number" min="0" step="1" value={quantity} onChange={(event) => { setQuantity(event.target.value); setError('') }} placeholder="Ex.: 10" required /></label>{error && <p className="product-adjustment-error" role="alert">{error}</p>}<button className="new-order-button" type="submit">Confirmar alteração <ArrowRight size={17} /></button></form></section></div>
}

function StockMovementDialog({ type, resources, onClose, onSubmit }) {
  const mode = type === 'EstoqueSaida' ? 'Saída' : type === 'EstoqueAjuste' ? 'Ajuste' : 'Entrada'
  const [selectedStockItem, setSelectedStockItem] = useState(mode === 'Entrada' ? 'novo' : resources.Estoque[0]?.id || '')
  const selectedItem = resources.Estoque.find((item) => String(item.id) === String(selectedStockItem))
  const isNewItem = mode === 'Entrada' && selectedStockItem === 'novo'
  const title = mode === 'Entrada' ? 'Registrar entrada' : mode === 'Saída' ? 'Registrar saída' : 'Ajustar saldo'
  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar"><X size={19} /></button><p>ESTOQUE</p><h2 id="resource-dialog-title">{title}</h2><span>{mode === 'Entrada' ? 'Selecione um item existente para somar a quantidade recebida ou cadastre um novo material.' : mode === 'Saída' ? 'Informe a retirada. O sistema bloqueia saídas acima do saldo disponível.' : 'Informe o saldo correto. A diferença será registrada como um ajuste.'}</span><form onSubmit={onSubmit}><label>Item existente<select name="stockItemId" value={selectedStockItem} onChange={(event) => setSelectedStockItem(event.target.value)} required>{mode === 'Entrada' && <option value="novo">Cadastrar novo item</option>}{resources.Estoque.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.amount}</option>)}</select></label>{selectedItem && <small className="stock-available">Saldo disponível: <b>{selectedItem.amount}</b></small>}{isNewItem && <><DialogField name="name" label="Nome do novo item" placeholder="Ex.: Tecido Chileno" /><DialogField name="category" label="Grupo" placeholder="Ex.: Tecidos" /></>} {mode === 'Entrada' && <label>Unidade<select name="unit" defaultValue={selectedItem?.unit || 'metros'}><option value="metros">Metros</option><option value="unidades">Unidades</option><option value="kg">Quilogramas (kg)</option><option value="rolos">Rolos</option><option value="caixas">Caixas</option></select></label>}{mode === 'Ajuste' ? <DialogField name="correctBalance" label="Saldo correto" type="number" min="0" step="any" placeholder="Ex.: 100" /> : <DialogField name="amount" label={mode === 'Entrada' ? 'Quantidade recebida' : 'Quantidade retirada'} type="number" min="0.001" step="any" placeholder="Ex.: 50" />}{mode === 'Entrada' && <DialogField name="minimum" label="Estoque mínimo (opcional)" type="number" min="0" step="any" placeholder="Ex.: 30" required={false} />}<DialogField name="note" label="Observação (opcional)" placeholder={mode === 'Ajuste' ? 'Ex.: Divergência no inventário' : 'Ex.: Compra do fornecedor'} required={false} /><button className="new-order-button" type="submit" disabled={!isNewItem && !selectedItem}>{title} <ArrowRight size={17} /></button></form></section></div>
}

function ResourceDialog({ type, resources, onClose, onSubmit }) {
  if (['Estoque', 'EstoqueSaida', 'EstoqueAjuste'].includes(type)) return <StockMovementDialog type={type} resources={resources} onClose={onClose} onSubmit={onSubmit} />
  const [selectedStockItem, setSelectedStockItem] = useState('novo')
  if (type === '__EstoqueLegado') {
    return (
      <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}>
        <section className="dashboard-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar"><X size={19} /></button>
          <p>ESTOQUE</p>
          <h2 id="resource-dialog-title">Registrar entrada</h2>
          <span>Selecione um item existente para somar a quantidade recebida ou cadastre um novo material.</span>
          <form onSubmit={onSubmit}>
            <label>
              Item existente

              <select
                name="stockItemId"
                value={selectedStockItem}
                onChange={(event) => setSelectedStockItem(event.target.value)}
              >
                <option value="novo">+ Cadastrar novo item</option>

                {resources.Estoque.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.amount}
                  </option>
                ))}
              </select>
            </label>

            {selectedStockItem === 'novo' && (
              <>
                <DialogField
                  name="name"
                  label="Nome do novo item"
                  placeholder="Ex.: Tecido Chileno"
                  required
                />

                <DialogField
                  name="category"
                  label="Grupo"
                  placeholder="Ex.: Tecidos"
                  required
                />
              </>
            )}

            <DialogField
              name="amount"
              label="Quantidade recebida"
              type="number"
              placeholder="Ex.: 50"
            />

            <label>
              Unidade

              <select name="unit" defaultValue="metros">
                <option value="metros">Metros</option>
                <option value="unidades">Unidades</option>
                <option value="kg">Quilogramas (kg)</option>
                <option value="rolos">Rolos</option>
                <option value="caixas">Caixas</option>
              </select>
            </label>

            <DialogField
              name="minimum"
              label="Estoque mínimo (opcional)"
              type="number"
              placeholder="Ex.: 30"
              required={false}
            />
            <DialogField name="note" label="Observação (opcional)" placeholder="Ex.: Compra do fornecedor" required={false} />
            <button className="new-order-button" type="submit">Registrar entrada <ArrowRight size={17} /></button>
          </form>
        </section>
      </div>
    )
  }

  const content = {
    Clientes: { title: 'Novo cliente', text: 'Cadastre quem compra de você para usar nos pedidos.', fields: <><DialogField name="name" label="Nome ou empresa" placeholder="Ex.: Loja Mimo" /><DialogField name="city" label="Cidade" placeholder="Ex.: Recife, PE" /><DialogField name="phone" label="WhatsApp" placeholder="(81) 99999-9999" /></> },
    Produtos: { title: 'Novo produto', text: 'Inclua um produto no catálogo da sua operação.', fields: <><DialogField name="name" label="Nome do produto" placeholder="Ex.: Vestido Aurora" /><DialogField name="category" label="Categoria" placeholder="Ex.: Vestidos" /><DialogField name="price" label="Preço de venda" placeholder="Ex.: 289,00" /><DialogField name="stock" label="Quantidade inicial" type="number" placeholder="0" /></> },
    'Produção': { title: 'Novo lote', text: 'Crie um lote para acompanhar o fluxo de produção.', fields: <><DialogField name="lot" label="Código do lote" placeholder="Ex.: Lote #0257" /><DialogField name="product" label="Produto" placeholder="Ex.: Vestido Aurora" /><DialogField name="quantity" label="Quantidade de peças" type="number" placeholder="0" /><label>Etapa inicial<select name="stage" defaultValue="Planejamento">{productionStages.map((stage) => <option key={stage}>{stage}</option>)}</select></label></> },
    Financeiro: { title: 'Novo lançamento', text: 'Registre um recebimento ou despesa para o seu controle.', fields: <><DialogField name="description" label="Descrição" placeholder="Ex.: Pedido Loja Mimo" /><DialogField name="dueDate" label="Vencimento" type="date" /><DialogField name="amount" label="Valor" placeholder="Ex.: 1.850,00" /><label>Tipo<select name="type" defaultValue="Recebimento"><option>Recebimento</option><option>Despesa</option></select></label></> },
  }[type]

  if (!content) return null

  return (
    <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="dashboard-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
        <button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar"><X size={19} /></button>
        <p>CADASTRO</p><h2 id="resource-dialog-title">{content.title}</h2>
        <span>{content.text} Os dados ficam salvos neste navegador até a API entrar.</span>
        <form onSubmit={onSubmit}>{content.fields}<button className="new-order-button" type="submit">Salvar <ArrowRight size={17} /></button></form>
      </section>
    </div>
  )
}

function DialogField({ name, label, type = 'text', placeholder, required = true, min, step }) {
  return <label>{label}<input name={name} type={type} placeholder={placeholder} required={required} min={min} step={step} /></label>
}

function OrderDialog({ onClose, onSubmit, defaultClient, clients, products }) {
  const [productName, setProductName] = useState(products[0]?.name || '')
  const [quantity, setQuantity] = useState(1)
  const product = products.find((item) => item.name === productName)
  const available = product?.stock || 0
  const orderValue = (product?.price || 0) * quantity

  return <div className="dashboard-dialog-backdrop" role="presentation" onMouseDown={onClose}><section className="dashboard-dialog" role="dialog" aria-modal="true" aria-labelledby="new-order-title" onMouseDown={(event) => event.stopPropagation()}><button className="dialog-close" type="button" onClick={onClose} aria-label="Fechar"><X size={19} /></button><p>NOVO PEDIDO</p><h2 id="new-order-title">Registre uma venda.</h2><span>Selecione um cliente e um produto já cadastrados. O valor é calculado automaticamente conforme a quantidade.</span><form onSubmit={onSubmit}><label>Cliente<select name="client" defaultValue={defaultClient} required><option value="" disabled>Selecione um cliente</option>{clients.map((client, index) => <option key={`${client}-${index}`}>{client}</option>)}</select></label><label>Produto<select name="product" value={productName} onChange={(event) => { setProductName(event.target.value); setQuantity(1) }} required>{products.map((item, index) => <option key={`${item.name}-${index}`} value={item.name}>{item.name} · {item.stock} un.</option>)}</select></label><small className="stock-available">Disponível para venda: <b>{available} unidade(s)</b></small><label>Quantidade<input name="quantity" type="number" min="1" max={available} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(available, Number(event.target.value) || 1)))} required /></label><label>Valor do pedido<input name="value" value={formatCurrency(orderValue)} readOnly /></label><button className="new-order-button" type="submit" disabled={!available}>Criar pedido <ArrowRight size={17} /></button></form></section></div>
}
