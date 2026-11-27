export type Lang = 'ar' | 'en'
export type Risk = 'conservative' | 'balanced' | 'growth'
export type ChartRange = '1W' | '1M' | '1Y' | 'ALL'
export type AssetKey = 'treasury' | 'gold' | 'equity' | 'cash'
export type TxKey = 'deposit' | 'withdraw' | 'yield' | 'buy' | 'income'

export type Asset = {
  key: AssetKey
  amount: number
  returnAmount: number
  returnRate: number
  color: string
}

export type Transaction = {
  id: string
  type: TxKey
  date: string
  amount: number
  status: 'completed' | 'pending'
}

export type Product = {
  id: string
  nameKey: 'app.invest.product1' | 'app.invest.product2' | 'app.invest.product3' | 'app.invest.product4'
  descKey: 'app.invest.product1Desc' | 'app.invest.product2Desc' | 'app.invest.product3Desc' | 'app.invest.product4Desc'
  yield: string
  min: number
  risk: 'low' | 'medium' | 'high'
  sharia: boolean
  icon: 'bank' | 'gold' | 'chart' | 'shield'
  accent: string
}

export const allocations: Record<Risk, Record<AssetKey, number>> = {
  conservative: { treasury: 65, gold: 25, equity: 5, cash: 5 },
  balanced: { treasury: 48, gold: 32, equity: 15, cash: 5 },
  growth: { treasury: 35, gold: 25, equity: 35, cash: 5 },
}

export const assetColors: Record<AssetKey, string> = {
  treasury: 'var(--asset-treasury)',
  gold: 'var(--asset-gold)',
  equity: 'var(--asset-equity)',
  cash: 'var(--asset-cash)',
}

export const assets: Asset[] = [
  { key: 'treasury', amount: 61646, returnAmount: 8420, returnRate: 15.8, color: assetColors.treasury },
  { key: 'gold', amount: 41098, returnAmount: 6310, returnRate: 18.2, color: assetColors.gold },
  { key: 'equity', amount: 19265, returnAmount: 3950, returnRate: 25.8, color: assetColors.equity },
  { key: 'cash', amount: 6421, returnAmount: 1260, returnRate: 19.5, color: assetColors.cash },
]

export const totalBalance = assets.reduce((sum, asset) => sum + asset.amount, 0)
export const totalReturn = assets.reduce((sum, asset) => sum + asset.returnAmount, 0)

export const chartSeries: Record<ChartRange, number[]> = {
  '1W': [122140, 122680, 122310, 123420, 124060, 123780, 124910, 125430, 125180, 126020, 126740, 127310, 126980, 127650, 128430],
  '1M': [112400, 113900, 113200, 116100, 115800, 118400, 117900, 120600, 119800, 122300, 121700, 124500, 123900, 126400, 128430],
  '1Y': [92400, 95800, 94100, 99900, 103200, 101800, 108600, 111300, 109700, 116400, 119800, 117900, 123600, 125100, 128430],
  ALL: [64000, 68800, 72100, 70500, 78400, 82900, 80600, 89400, 94300, 92100, 102600, 109800, 106400, 118900, 128430],
}

export const transactions: Transaction[] = [
  { id: 'tx-1', type: 'yield', date: '2026-11-27', amount: 142.6, status: 'completed' },
  { id: 'tx-2', type: 'buy', date: '2026-11-26', amount: -2500, status: 'completed' },
  { id: 'tx-3', type: 'deposit', date: '2026-11-25', amount: 8000, status: 'completed' },
  { id: 'tx-4', type: 'income', date: '2026-11-24', amount: 1500, status: 'completed' },
  { id: 'tx-5', type: 'withdraw', date: '2026-11-22', amount: -3200, status: 'completed' },
  { id: 'tx-6', type: 'yield', date: '2026-11-21', amount: 138.4, status: 'completed' },
  { id: 'tx-7', type: 'deposit', date: '2026-11-20', amount: 4500, status: 'pending' },
]

export const products: Product[] = [
  { id: 'treasury', nameKey: 'app.invest.product1', descKey: 'app.invest.product1Desc', yield: '19.5%', min: 100, risk: 'low', sharia: false, icon: 'bank', accent: 'var(--asset-treasury)' },
  { id: 'gold', nameKey: 'app.invest.product2', descKey: 'app.invest.product2Desc', yield: '18.2%', min: 250, risk: 'medium', sharia: true, icon: 'gold', accent: 'var(--asset-gold)' },
  { id: 'egx', nameKey: 'app.invest.product3', descKey: 'app.invest.product3Desc', yield: '25.8%', min: 500, risk: 'high', sharia: false, icon: 'chart', accent: 'var(--asset-equity)' },
  { id: 'islamic', nameKey: 'app.invest.product4', descKey: 'app.invest.product4Desc', yield: '17.4%', min: 100, risk: 'low', sharia: true, icon: 'shield', accent: 'var(--asset-cash)' },
]

export function formatMoney(value: number, lang: Lang): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value))
  const currency = lang === 'ar' ? 'ج.م' : 'EGP'
  return `${value < 0 ? '-' : ''}${formatted} ${currency}`
}

export function formatDate(value: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}
