// Repositório temporário do dashboard. A página conhece somente este contrato;
// quando a API existir, ele poderá ser substituído sem alterar os componentes.
const KEYS = {
  orders: 'fio-dashboard-demo-orders',
  resources: 'fio-dashboard-demo-resources',
  payments: 'fio-dashboard-demo-payments',
  stockMovements: 'fio-dashboard-demo-stock-movements',
}

export const demoSeed = {
  Clientes: [
    { id: 'client-mimo', name: 'Loja Mimo', city: 'Recife, PE' },
    { id: 'client-solar', name: 'Boutique Solar', city: 'Caruaru, PE' },
    { id: 'client-viva', name: 'Moda Viva', city: 'Olinda, PE' },
    { id: 'client-nuvem', name: 'Ateliê Nuvem', city: 'Recife, PE' },
  ],
  Produtos: [
    { id: 'product-aurora', name: 'Vestido Aurora', category: 'Vestidos', price: '289', stock: 32 },
    { id: 'product-lume', name: 'Conjunto Lume', category: 'Conjuntos', price: '239', stock: 20 },
    { id: 'product-iris', name: 'Blusa Íris', category: 'Blusas', price: '119', stock: 48 },
    { id: 'product-brisa', name: 'Saia Brisa', category: 'Saias', price: '159', stock: 14 },
  ],
  Estoque: [
    { id: 'stock-linho', name: 'Tecido Linho Natural', category: 'Tecidos', amount: '18 kg', unit: 'kg', minimum: '30 kg' },
    { id: 'stock-ziper', name: 'Zíper invisível preto', category: 'Aviamentos', amount: '86 un.', unit: 'un.', minimum: '120 un.' },
    { id: 'stock-tag', name: 'Tag Fio coleção verão', category: 'Embalagens', amount: '480 un.', unit: 'un.', minimum: '1000 un.' },
    { id: 'stock-botao', name: 'Botão madrepérola', category: 'Aviamentos', amount: '640 un.', unit: 'un.', minimum: '400 un.' },
  ],
  Produção: [],
  Financeiro: [],
}

function read(key, fallback) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key))
    return value ?? fallback
  } catch {
    return fallback
  }
}

function mergeByName(seed, saved) {
  const persisted = Array.isArray(saved) ? saved : []
  const names = new Set(persisted.map((item) => String(item.name || '').trim().toLowerCase()))
  return [...persisted, ...seed.filter((item) => !names.has(item.name.toLowerCase()))]
}

export function loadDashboardDemo() {
  const savedResources = read(KEYS.resources, {})
  const resources = Object.fromEntries(Object.entries(demoSeed).map(([type, seed]) => [type, mergeByName(seed, savedResources[type])]))
  const financeIds = new Set()
  resources.Financeiro = resources.Financeiro.map((item, index) => {
    let id = item.id || `Financeiro-recuperado-${index}`
    if (financeIds.has(id)) id = `${id}-recuperado-${index}`
    financeIds.add(id)
    return { ...item, id }
  })
  return {
    orders: read(KEYS.orders, []),
    resources,
    payments: read(KEYS.payments, []),
    stockMovements: read(KEYS.stockMovements, []),
  }
}

export function saveDashboardDemo(section, value) {
  const key = KEYS[section]
  if (!key) return
  window.localStorage.setItem(key, JSON.stringify(value))
}
