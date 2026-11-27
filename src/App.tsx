import { useEffect, useId, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import { Icon, type IconName } from './components/Icon'
import {
  allocations,
  assets,
  assetColors,
  chartSeries,
  formatDate,
  formatMoney,
  products,
  totalBalance,
  totalReturn,
  transactions,
  type AssetKey,
  type ChartRange,
  type Risk,
  type TxKey,
} from './data'
import { makeTranslator, type CopyKey, type Lang } from './i18n'
import './styles.css'

type View = 'landing' | 'overview' | 'portfolio' | 'investments' | 'transactions' | 'automation' | 'verification' | 'settings'
type AppView = Exclude<View, 'landing'>
type T = (key: CopyKey) => string
type Notify = (key: CopyKey) => void

const mainNav: Array<{ view: AppView; icon: IconName; label: CopyKey }> = [
  { view: 'overview', icon: 'home', label: 'nav.overview' },
  { view: 'portfolio', icon: 'pie', label: 'nav.portfolio' },
  { view: 'investments', icon: 'trend', label: 'nav.investments' },
  { view: 'transactions', icon: 'receipt', label: 'nav.transactions' },
  { view: 'automation', icon: 'sparkles', label: 'nav.automation' },
  { view: 'verification', icon: 'shield', label: 'nav.verification' },
  { view: 'settings', icon: 'settings', label: 'nav.settings' },
]

const txMeta: Record<TxKey, { label: CopyKey; icon: IconName }> = {
  deposit: { label: 'app.tx.deposit', icon: 'arrowDown' },
  withdraw: { label: 'app.tx.withdraw', icon: 'arrowUp' },
  yield: { label: 'app.tx.yield', icon: 'trend' },
  buy: { label: 'app.tx.buy', icon: 'gold' },
  income: { label: 'app.tx.income', icon: 'repeat' },
}

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function buildChart(data: number[], width = 600, height = 180, pad = 8) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const points = data.map((value, index) => [
    pad + (index / (data.length - 1)) * (width - pad * 2),
    height - pad - ((value - min) / span) * (height - pad * 2),
  ] as const)
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return { line, area: `${line} L${width - pad} ${height - pad} L${pad} ${height - pad} Z`, points }
}

function GrowthChart({ data, range }: { data: number[]; range: ChartRange }) {
  const gradientId = useId().replace(/:/g, '')
  const { line, area, points } = buildChart(data)
  const last = points[points.length - 1]
  const labels: Record<ChartRange, string[]> = {
    '1W': ['Sat', 'Mon', 'Wed', 'Fri', 'Sun'],
    '1M': ['W1', 'W2', 'W3', 'W4', 'Now'],
    '1Y': ['Dec', 'Mar', 'Jun', 'Sep', 'Now'],
    ALL: ['2022', '2023', '2024', '2025', 'Now'],
  }

  return (
    <div className="chart-wrap" dir="ltr">
      <svg className="growth-chart" viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-accent)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--chart-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[36, 90, 144].map((y) => (
          <line key={y} x1="0" y1={y} x2="600" y2={y} stroke="var(--chart-grid)" strokeWidth="1" strokeDasharray="4 6" />
        ))}
        <path d={area} fill={`url(#${gradientId})`} />
        <path className="growth-line" d={line} fill="none" stroke="var(--chart-accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={last[0]} cy={last[1]} r="5" fill="var(--chart-accent)" stroke="#fff" strokeWidth="2.5" />
      </svg>
      <div className="chart-labels">
        {labels[range].map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  )
}

function DonutChart({ values, colors, label, value }: { values: number[]; colors: string[]; label: string; value: string }) {
  const radius = 70
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="donut-wrap">
      <svg className="donut" viewBox="0 0 168 168" aria-hidden="true">
        <circle cx="84" cy="84" r={radius} fill="none" stroke="var(--subtle)" strokeWidth="18" />
        {values.map((item, index) => {
          const length = (item / 100) * circumference
          const dashOffset = -offset
          offset += length
          return (
            <circle
              className="donut-segment"
              key={colors[index]}
              cx="84"
              cy="84"
              r={radius}
              fill="none"
              stroke={colors[index]}
              strokeWidth="18"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={dashOffset}
            />
          )
        })}
      </svg>
      <div className="donut-center">
        <span className="label">{label}</span>
        <span className="value num" dir="ltr">{value}</span>
      </div>
    </div>
  )
}

function Brand({ t }: { t: T }) {
  return (
    <div className="brand">
      <div className="brand-mark">A</div>
      <div>
        <div className="brand-name">Aura Wealth</div>
        <div className="brand-tagline">{t('nav.brandTagline')}</div>
      </div>
    </div>
  )
}

function LanguageSwitch({ lang, setLang }: { lang: Lang; setLang: (lang: Lang) => void }) {
  return (
    <div className="lang-switch segmented">
      <button className={lang === 'ar' ? 'active' : ''} onClick={() => setLang('ar')} type="button">العربية</button>
      <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')} type="button">English</button>
    </div>
  )
}

function LandingPage({ t, lang, setLang, dark, setDark, risk, setRisk, onOpenApp }: { t: T; lang: Lang; setLang: (lang: Lang) => void; dark: boolean; setDark: (dark: boolean) => void; risk: Risk; setRisk: (risk: Risk) => void; onOpenApp: () => void }) {
  const [balance, setBalance] = useState(128450.8)
  const [timeframe, setTimeframe] = useState<'1D' | '1M' | '1Y'>('1Y')
  const [showDemo, setShowDemo] = useState(false)
  const [simDone, setSimDone] = useState(false)
  const riskLevelFromRisk: Record<Risk, number> = { conservative: 2, balanced: 4, growth: 5 }
  const [riskLevel, setRiskLevel] = useState(riskLevelFromRisk[risk])
  const gradientId = useId().replace(/:/g, '')
  const chartKey = timeframe === '1D' ? '1W' : timeframe
  const chart = buildChart(chartSeries[chartKey], 500, 140, 4)
  const riskProfiles: Record<number, { labelKey: CopyKey; eq: number; cr: number; re: number }> = {
    1: { labelKey: 'ref.invest.risk1', eq: 10, cr: 75, re: 15 },
    2: { labelKey: 'ref.invest.risk2', eq: 25, cr: 55, re: 20 },
    3: { labelKey: 'ref.invest.risk3', eq: 40, cr: 40, re: 20 },
    4: { labelKey: 'ref.invest.risk4', eq: 50, cr: 35, re: 15 },
    5: { labelKey: 'ref.invest.risk5', eq: 75, cr: 15, re: 10 },
  }
  const profile = riskProfiles[riskLevel]

  return (
    <div className="ref-page">
      <header className="ref-header">
        <div className="ref-nav">
          <div className="ref-brand">
            <span className="ref-brand-mark">A</span>
            <span><span className="ref-brand-name">أورا ويلث</span><span className="ref-brand-sub">{t('ref.brand.sub')}</span></span>
          </div>
          <nav className="ref-nav-links">
            <a href="#ref-features">{t('ref.nav.features')}</a>
            <a href="#ref-wallet">{t('ref.nav.wallet')}</a>
            <a href="#ref-invest">{t('ref.nav.invest')}</a>
            <a href="#ref-security">{t('ref.nav.security')}</a>
            <a href="#ref-footer">{t('ref.nav.fees')}</a>
          </nav>
          <div className="ref-header-actions">
            <a className="ref-login" href="#ref-footer">{t('ref.nav.login')}</a>
            <button className="ref-lang-mini" type="button" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'ع'}</button>
            <button className="ref-theme-btn" type="button" aria-label={dark ? t('common.lightMode') : t('common.darkMode')} onClick={() => setDark(!dark)}>
              <span className="material-symbols-outlined">{dark ? 'light_mode' : 'dark_mode'}</span>
            </button>
            <button className="ref-account-btn" type="button" onClick={onOpenApp}>{t('ref.nav.account')}</button>
          </div>
        </div>
      </header>

      <main className="ref-main">
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          <div className="ref-ambient one" />
          <div className="ref-ambient two" />
          <section className="ref-wrap ref-hero">
            <div className="ref-hero-grid">
              <div className="ref-hero-copy">
                <h1 className="ref-hero-title">{t('ref.hero.title1')} <span className="ref-underline">{t('ref.hero.title2')}</span> {t('ref.hero.title3')}</h1>
                <p className="ref-hero-sub">{t('ref.hero.sub')}</p>
                <div className="ref-hero-actions">
                  <button className="ref-primary-cta" type="button" onClick={onOpenApp}>{t('ref.hero.start')}<span className="material-symbols-outlined">arrow_forward</span></button>
                  <button className="ref-secondary-cta" type="button" onClick={() => setShowDemo(true)}><span className="material-symbols-outlined">play_circle</span>{t('ref.hero.demo')}</button>
                </div>
                <div className="ref-reassurance">
                  <span><span className="material-symbols-outlined">check_circle</span>{t('ref.hero.r1')}</span>
                  <span>·</span>
                  <span><span className="material-symbols-outlined">check_circle</span>{t('ref.hero.r2')}</span>
                  <span>·</span>
                  <span><span className="material-symbols-outlined">check_circle</span>{t('ref.hero.r3')}</span>
                </div>
                <div className="ref-social-bar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div className="ref-avatars"><span className="ref-avatar">م</span><span className="ref-avatar">ك</span><span className="ref-avatar">س</span><span className="ref-avatar more">+140k</span></div>
                    <div className="ref-rating">
                      <span className="ref-stars">{Array.from({ length: 5 }, (_, index) => <span className="material-symbols-outlined" key={index}>star</span>)}<strong>{t('ref.hero.rating')}</strong></span>
                      <p>{t('ref.hero.users')}</p>
                    </div>
                  </div>
                  <div className="ref-auc"><strong className="num" dir="rtl">{t('ref.hero.auc')}</strong><p>{t('ref.hero.aucLabel')}</p></div>
                </div>
              </div>

              <div className="ref-showcase">
                <div className="ref-showcase-card">
                  <div className="ref-showcase-head">
                    <div>
                      <div className="ref-live-label"><span className="ref-live-dot" />{t('ref.show.total')}</div>
                      <span className="ref-balance num" dir="ltr">{formatMoney(balance, lang)}</span>
                      <span className="ref-return-pill"><span className="material-symbols-outlined">trending_up</span>{t('ref.show.annual')}</span>
                    </div>
                    <div className="ref-timeframe">
                      {(['1D', '1M', '1Y'] as const).map((option) => (
                        <button className={timeframe === option ? 'active' : ''} key={option} type="button" onClick={() => setTimeframe(option)}>{t(`ref.show.${option === '1D' ? 'day' : option === '1M' ? 'month' : 'year'}` as CopyKey)}</button>
                      ))}
                    </div>
                  </div>
                  <div className="ref-chart-box" dir="ltr">
                    <svg viewBox="0 0 500 140" preserveAspectRatio="none" aria-hidden="true">
                      <defs>
                        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-accent)" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="var(--chart-accent)" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path d={chart.area} fill={`url(#${gradientId})`} />
                      <path className="ref-chart-line" d={chart.line} fill="none" stroke="var(--chart-accent)" strokeLinecap="round" strokeWidth="2.5" />
                      {[4, 9, 14].map((index) => (
                        <circle key={index} cx={chart.points[index][0]} cy={chart.points[index][1]} r={index === 14 ? 5 : 4} fill={index === 14 ? 'var(--chart-accent)' : '#fff'} stroke="var(--chart-accent)" strokeWidth="2" />
                      ))}
                    </svg>
                    <div className="ref-chart-tooltip">{t('ref.show.profit')}</div>
                  </div>
                  <div className="ref-vault-grid">
                    <div className="ref-vault">
                      <div className="ref-vault-top"><span>{t('ref.show.vault1')}</span><span className="material-symbols-outlined">savings</span></div>
                      <div className="ref-vault-value num" dir="ltr">54,200 ج.م</div>
                      <span className="ref-vault-note">{t('ref.show.vault1Note')}</span>
                    </div>
                    <div className="ref-vault blue">
                      <div className="ref-vault-top"><span>{t('ref.show.vault2')}</span><span className="material-symbols-outlined">query_stats</span></div>
                      <div className="ref-vault-value num" dir="ltr">62,110 ج.م</div>
                      <span className="ref-vault-note">{t('ref.show.vault2Note')}</span>
                    </div>
                    <div className="ref-vault grey">
                      <div className="ref-vault-top"><span>{t('ref.show.vault3')}</span><span className="material-symbols-outlined">credit_card</span></div>
                      <div className="ref-vault-value num" dir="ltr">12,140 ج.م</div>
                      <span className="ref-vault-note">{t('ref.show.vault3Note')}</span>
                    </div>
                  </div>
                  <div className="ref-showcase-foot">
                    <span className="ref-secure-note"><span className="material-symbols-outlined">lock</span>{t('ref.show.secure')}</span>
                    <div className="ref-mini-actions">
                      <button className="ref-deposit-btn" type="button" onClick={() => setBalance((value) => value + 1000)}><span className="material-symbols-outlined">add</span>{t('ref.show.deposit')}</button>
                      <button className="ref-auto-btn" type="button" onClick={onOpenApp}><span className="material-symbols-outlined">swap_horiz</span>{t('ref.show.auto')}</button>
                    </div>
                  </div>
                </div>
                <div className="ref-obsidian">
                  <div className="ref-obsidian-top"><span><span className="ref-obsidian-dot" />{t('ref.show.cardLabel')}</span><span className="material-symbols-outlined">contactless</span></div>
                  <div className="ref-chip" />
                  <div className="ref-card-num">{t('ref.show.cardEnding')}</div>
                  <div className="ref-obsidian-foot"><div><small>Aura member</small><strong>{t('ref.show.cardName')}</strong></div><div style={{ textAlign: 'end' }}><small>Auto-invest</small><strong className="active">{t('ref.show.cardAuto')}</strong></div></div>
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="ref-strip">
          <div className="ref-strip-inner">
            <div className="ref-strip-head"><span className="ref-strip-label">{t('ref.strip.label')}</span></div>
            <div className="ref-press">
              {(['press1', 'press2', 'press3', 'press4', 'press5'] as const).map((key) => <span key={key}>{t(`ref.strip.${key}` as CopyKey)}</span>)}
            </div>
            <div className="ref-pillars">
              <div className="ref-pillar"><span className="ref-pillar-icon"><span className="material-symbols-outlined">shield</span></span><div><strong>{t('ref.strip.p1Title')}</strong><p>{t('ref.strip.p1Desc')}</p></div></div>
              <div className="ref-pillar"><span className="ref-pillar-icon"><span className="material-symbols-outlined">payments</span></span><div><strong>{t('ref.strip.p2Title')}</strong><p>{t('ref.strip.p2Desc')}</p></div></div>
              <div className="ref-pillar"><span className="ref-pillar-icon"><span className="material-symbols-outlined">price_check</span></span><div><strong>{t('ref.strip.p3Title')}</strong><p>{t('ref.strip.p3Desc')}</p></div></div>
            </div>
          </div>
        </section>

        <section className="ref-wrap ref-section" id="ref-features">
          <div className="ref-section-head">
            <span className="ref-section-eyebrow"><span className="material-symbols-outlined">architecture</span>{t('ref.features.eyebrow')}</span>
            <h2 className="ref-section-title">{t('ref.features.title')}</h2>
            <p className="ref-section-desc">{t('ref.features.desc')}</p>
          </div>
          <div className="ref-bento">
            <article className="ref-feature-card wide" id="ref-wallet">
              <div className="ref-feature-top"><span className="ref-feature-icon"><span className="material-symbols-outlined">account_balance_wallet</span></span><span className="ref-feature-badge">{t('ref.wallet.badge')}</span></div>
              <h3>{t('ref.wallet.title')}</h3>
              <p>{t('ref.wallet.desc')}</p>
              <ul className="ref-bullets">
                {(['b1', 'b2', 'b3'] as const).map((key) => <li key={key}><span className="material-symbols-outlined">done</span>{t(`ref.wallet.${key}` as CopyKey)}</li>)}
              </ul>
              <div className="ref-tx-mock">
                <div className="ref-tx-title"><span>{t('ref.wallet.txTitle')}</span><span onClick={onOpenApp}>{t('ref.wallet.viewAll')}</span></div>
                <div className="ref-tx-row">
                  <div className="ref-tx-identity"><span className="ref-tx-icon"><span className="material-symbols-outlined">shopping_bag</span></span><div className="ref-tx-copy"><strong>{t('ref.wallet.tx1')}</strong><span>{t('ref.wallet.tx1Note')}</span></div></div>
                  <div className="ref-tx-amount"><strong dir="ltr">{t('ref.wallet.tx1Amount')}</strong><span>{t('ref.wallet.tx1Tag')}</span></div>
                </div>
                <div className="ref-tx-row">
                  <div className="ref-tx-identity"><span className="ref-tx-icon green"><span className="material-symbols-outlined">trending_up</span></span><div className="ref-tx-copy"><strong>{t('ref.wallet.tx2')}</strong><span>{t('ref.wallet.tx2Note')}</span></div></div>
                  <div className="ref-tx-amount"><strong className="green" dir="ltr">{t('ref.wallet.tx2Amount')}</strong><span>{t('ref.wallet.tx2Tag')}</span></div>
                </div>
              </div>
            </article>

            <article className="ref-feature-card narrow" id="ref-invest">
              <div className="ref-feature-top"><span className="ref-feature-icon dark"><span className="material-symbols-outlined">candlestick_chart</span></span><span className="ref-feature-badge grey">{t('ref.invest.badge')}</span></div>
              <h3>{t('ref.invest.title')}</h3>
              <p>{t('ref.invest.desc')}</p>
              <div className="ref-risk-panel">
                <div className="ref-risk-head"><span>{t('ref.invest.strategy')}</span><span>{t(profile.labelKey)}</span></div>
                <input
                  className="ref-range"
                  type="range"
                  min="1"
                  max="5"
                  value={riskLevel}
                  onChange={(event) => {
                    const value = Number(event.target.value)
                    setRiskLevel(value)
                    setRisk(value >= 5 ? 'growth' : value <= 2 ? 'conservative' : 'balanced')
                  }}
                />
                <div className="ref-risk-scale"><span>{t('ref.invest.risk1')}</span><span>{t('ref.invest.risk3')}</span><span>{t('ref.invest.risk5')}</span></div>
                <div className="ref-alloc-stack">
                  <div className="ref-alloc-row"><div><span>{t('ref.invest.eq')}</span><span className="num" dir="ltr">{profile.eq}%</span></div><span className="ref-alloc-track"><span className="ref-alloc-fill" style={{ width: `${profile.eq}%` }} /></span></div>
                  <div className="ref-alloc-row"><div><span>{t('ref.invest.cr')}</span><span className="num" dir="ltr">{profile.cr}%</span></div><span className="ref-alloc-track"><span className="ref-alloc-fill green" style={{ width: `${profile.cr}%` }} /></span></div>
                  <div className="ref-alloc-row"><div><span>{t('ref.invest.re')}</span><span className="num" dir="ltr">{profile.re}%</span></div><span className="ref-alloc-track"><span className="ref-alloc-fill blue" style={{ width: `${profile.re}%` }} /></span></div>
                </div>
              </div>
              <div className="ref-rebalance-note"><span className="material-symbols-outlined">autorenew</span>{t('ref.invest.note')}</div>
            </article>

            <article className="ref-feature-card full">
              <div className="ref-analytics-grid">
                <div>
                  <span className="ref-feature-icon blue"><span className="material-symbols-outlined">analytics</span></span>
                  <h3 style={{ marginTop: '1rem' }}>{t('ref.analytics.title')}</h3>
                  <p>{t('ref.analytics.desc')}</p>
                  <div className="ref-metrics-grid">
                    <div className="ref-metric"><span>{t('ref.analytics.metric1')}</span><strong className="num" dir="ltr">{t('ref.analytics.metric1Value')}<small> {t('ref.analytics.metric1Note')}</small></strong><p>{t('ref.analytics.metric1Desc')}</p></div>
                    <div className="ref-metric"><span>{t('ref.analytics.metric2')}</span><strong className="green num" dir="ltr">{t('ref.analytics.metric2Value')}</strong><p>{t('ref.analytics.metric2Desc')}</p></div>
                  </div>
                </div>
                <div className="ref-compare-card">
                  <div className="ref-compare-head"><span>{t('ref.analytics.chartTitle')}</span><code>{t('ref.analytics.chartBadge')}</code></div>
                  <div className="ref-compare-row"><div><span>{t('ref.analytics.barAura')}</span><strong className="num" dir="ltr">{t('ref.analytics.auraValue')}</strong></div><div className="ref-compare-track"><span className="ref-compare-fill" style={{ width: '100%' }} /></div></div>
                  <div className="ref-compare-row muted"><div><span>{t('ref.analytics.barBank')}</span><span className="num" dir="ltr">{t('ref.analytics.bankValue')}</span></div><div className="ref-compare-track"><span className="ref-compare-fill muted" style={{ width: '42%' }} /></div></div>
                  <div className="ref-compare-gap"><span>{t('ref.analytics.gapLabel')}</span><strong className="num" dir="ltr">{t('ref.analytics.gapValue')}</strong></div>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="ref-steps-section">
          <div className="ref-wrap ref-section">
            <div className="ref-section-head" style={{ marginInline: 'auto', textAlign: 'center' }}>
              <span className="ref-section-eyebrow">{t('ref.steps.eyebrow')}</span>
              <h2 className="ref-section-title">{t('ref.steps.title')}</h2>
              <p className="ref-section-desc">{t('ref.steps.desc')}</p>
            </div>
            <div className="ref-steps">
              {(['s1', 's2', 's3'] as const).map((key, index) => (
                <article className="ref-step" key={key}>
                  <span className="ref-step-num num" dir="rtl">{index + 1}</span>
                  <h3>{t(`ref.steps.${key}t` as CopyKey)}</h3>
                  <p>{t(`ref.steps.${key}d` as CopyKey)}</p>
                  <span className="ref-step-tag"><span className="material-symbols-outlined">{['flash_on', 'tune', 'trending_up'][index]}</span>{t(`ref.steps.${key}tag` as CopyKey)}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="ref-wrap ref-section" id="ref-security">
          <div className="ref-security">
            <div className="ref-security-glow" />
            <div className="ref-security-grid">
              <div>
                <span className="ref-security-pill"><span className="material-symbols-outlined">verified_user</span>{t('ref.security.pill')}</span>
                <h2>{t('ref.security.title')}</h2>
                <p>{t('ref.security.desc')}</p>
                <div className="ref-security-cards">
                  <div className="ref-security-card"><span className="material-symbols-outlined">lock</span><strong>{t('ref.security.c1t')}</strong><p>{t('ref.security.c1d')}</p></div>
                  <div className="ref-security-card"><span className="material-symbols-outlined">encrypted</span><strong>{t('ref.security.c2t')}</strong><p>{t('ref.security.c2d')}</p></div>
                </div>
              </div>
              <div className="ref-badge-visual">
                <div className="ref-fingerprint"><span className="material-symbols-outlined">fingerprint</span></div>
                <strong>{t('ref.security.badgeTitle')}</strong>
                <p>{t('ref.security.badgeDesc')}</p>
                <span className="ref-badge-code">{t('ref.security.badgeCode')}</span>
              </div>
            </div>
          </div>
        </section>

        <section className="ref-wrap ref-section">
          <div className="ref-reviews-head">
            <div><span className="ref-section-eyebrow">{t('ref.reviews.eyebrow')}</span><h2 className="ref-section-title">{t('ref.reviews.title')}</h2></div>
            <div className="ref-reviews-score"><strong>{t('ref.hero.rating')}</strong><span>{t('ref.reviews.rating')}</span></div>
          </div>
          <div className="ref-reviews">
            {(['r1', 'r2', 'r3'] as const).map((key) => (
              <article className="ref-review" key={key}>
                <div><span className="material-symbols-outlined">star</span><span className="material-symbols-outlined">star</span><span className="material-symbols-outlined">star</span><span className="material-symbols-outlined">star</span><span className="material-symbols-outlined">star</span><blockquote>{t(`ref.reviews.${key}` as CopyKey)}</blockquote></div>
                <div className="ref-reviewer"><span className="ref-reviewer-img">{t(`ref.reviews.${key}n` as CopyKey).slice(0, 2)}</span><div><strong>{t(`ref.reviews.${key}n` as CopyKey)}</strong><span>{t(`ref.reviews.${key}role` as CopyKey)}</span></div></div>
              </article>
            ))}
          </div>
        </section>

        <section className="ref-wrap ref-bottom-cta">
          <div className="ref-cta-inner">
            <div className="ref-cta-content">
              <span className="ref-cta-pill"><span />{t('ref.cta.pill')}</span>
              <h2>{t('ref.cta.title')}</h2>
              <p>{t('ref.cta.desc')}</p>
              <div className="ref-cta-actions">
                <button className="ref-cta-main" type="button" onClick={onOpenApp}>{t('ref.cta.primary')}<span className="material-symbols-outlined">arrow_forward</span></button>
                <a className="ref-cta-alt" href="#ref-footer">{t('ref.cta.secondary')}</a>
              </div>
              <div className="ref-cta-trusts">
                <span><span className="material-symbols-outlined">verified</span>{t('ref.cta.t1')}</span>
                <span><span className="material-symbols-outlined">lock</span>{t('ref.cta.t2')}</span>
                <span><span className="material-symbols-outlined">money_off</span>{t('ref.cta.t3')}</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="ref-footer" id="ref-footer">
        <div className="ref-footer-inner">
          <div className="ref-footer-grid">
            <div className="ref-footer-about">
              <div className="ref-brand" style={{ marginBottom: '1rem' }}><span className="ref-brand-mark">A</span><div><span className="ref-brand-name">أورا ويلث</span><span className="ref-brand-sub">Aura Wealth</span></div></div>
              <p>{t('ref.footer.about')}</p>
              <span className="ref-footer-secure"><span className="material-symbols-outlined">lock</span>256-Bit</span>
            </div>
            <div className="ref-footer-col"><h4>{t('ref.footer.products')}</h4><a href="#ref-features">{t('ref.footer.product1')}</a><a href="#ref-features">{t('ref.footer.product2')}</a><a href="#ref-invest">{t('ref.footer.product3')}</a></div>
            <div className="ref-footer-col"><h4>{t('ref.footer.support')}</h4><a href="#ref-footer">{t('ref.footer.support1')}</a><a href="#ref-footer">{t('ref.footer.support2')}</a></div>
            <div className="ref-footer-col"><h4>{t('ref.footer.legal')}</h4><a href="#ref-footer">{t('ref.footer.legal1')}</a><a href="#ref-footer">{t('ref.footer.legal2')}</a></div>
          </div>
          <div className="ref-footer-bottom"><span>© 2026 Aura Wealth Egypt. {t('landing.footer.rights')}</span><span>{t('landing.footer.disclaimer')}</span></div>
        </div>
      </footer>

      {showDemo && (
        <div className="ref-modal" role="dialog" aria-modal="true" aria-label={t('ref.modal.title')}>
          <div className="ref-modal-card">
            <button className="ref-modal-close" type="button" aria-label={t('common.close')} onClick={() => setShowDemo(false)}><span className="material-symbols-outlined">close</span></button>
            <div className="ref-modal-head"><span><span className="material-symbols-outlined">play_circle</span></span><div><h3>{t('ref.modal.title')}</h3><p>{t('ref.modal.desc')}</p></div></div>
            <div className="ref-sim-row">
              <div><small>{t('ref.modal.simTitle')}</small><strong className="num" dir="ltr">{t('ref.modal.amount')}</strong></div>
              <button className={`ref-sim-action ${simDone ? 'done' : ''}`} type="button" onClick={() => setSimDone(true)}>{simDone ? t('ref.modal.done') : t('ref.modal.action')}</button>
            </div>
            <div className={`ref-sim-flow ${simDone ? 'dim' : ''}`}>
              {(['flow1', 'flow2', 'flow3'] as const).map((key) => <div className="ref-sim-line" key={key}><span />{t(`ref.modal.${key}` as CopyKey)}</div>)}
            </div>
            <div className="ref-modal-foot"><button className="ref-cta-main" type="button" onClick={onOpenApp}>{t('ref.modal.open')}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}

function TxTable({ t, lang, items }: { t: T; lang: Lang; items: typeof transactions }) {
  return (
    <div>
      <div className="tx-row tx-head">
        <span>{t('app.tx.type')}</span>
        <span>{t('app.tx.date')}</span>
        <span>{t('app.tx.amount')}</span>
        <span>{t('app.tx.status')}</span>
      </div>
      {items.map((tx) => {
        const meta = txMeta[tx.type]
        const positive = tx.amount > 0
        return (
          <div className="tx-row" key={tx.id}>
            <div className="tx-type">
              <span className={`tx-icon ${positive ? 'positive' : 'negative'}`}><Icon name={meta.icon} size={16} /></span>
              <span>{t(meta.label)}</span>
            </div>
            <span className="tx-date">{formatDate(tx.date, lang)}</span>
            <span className={`tx-amount num ${positive ? 'positive' : ''}`} dir="ltr">{formatMoney(tx.amount, lang)}</span>
            <span className="tx-status"><span className={`badge ${tx.status === 'completed' ? 'badge-success' : 'badge-info'}`}>{t(tx.status === 'completed' ? 'app.tx.completed' : 'app.tx.pending')}</span></span>
          </div>
        )
      })}
    </div>
  )
}

function Overview({ t, lang, range, setRange, risk, notify, setView }: { t: T; lang: Lang; range: ChartRange; setRange: (range: ChartRange) => void; risk: Risk; notify: Notify; setView: (view: View) => void }) {
  const allocation = allocations[risk]
  const ranges: ChartRange[] = ['1W', '1M', '1Y', 'ALL']
  const comparison = [
    { label: t('app.vsAura'), value: '17.4%', width: 100, color: 'var(--chart-accent)' },
    { label: t('app.vsInflation'), value: '12.8%', width: 74, color: '#d9a441' },
    { label: t('app.vsBank'), value: '8.5%', width: 49, color: '#46464d' },
  ]

  return (
    <>
      <div className="app-heading">
        <div><h1>{t('app.hello')}</h1><p>{t('app.subtitle')}</p></div>
        <span className="badge badge-success"><Icon name="check" size={14} />{t('app.kyc.done')}</span>
      </div>

      <section className="balance-hero">
        <div>
          <div className="balance-label">{t('app.balance')}</div>
          <div className="balance-amount num" dir="ltr">{formatMoney(totalBalance, lang)}</div>
          <div className="balance-meta">
            <div><div className="label">{t('app.dailyYield')}</div><div className="value positive num" dir="ltr">+{formatMoney(142.6, lang)}</div></div>
            <div><div className="label">{t('app.monthChange')}</div><div className="value num" dir="ltr">+3.8%</div></div>
            <div><div className="label">{t('app.totalReturn')}</div><div className="value num" dir="ltr">+{formatMoney(totalReturn, lang)}</div></div>
          </div>
          <div className="hero-buttons">
            <button className="btn btn-success" type="button" onClick={() => notify('toast.deposit')}><Icon name="plus" size={16} />{t('app.deposit')}</button>
            <button className="btn btn-light" type="button" onClick={() => notify('toast.withdraw')}><Icon name="minus" size={16} />{t('app.withdraw')}</button>
          </div>
        </div>
        <div className="hero-side">
          <div className="hero-side-card">
            <div className="label">{t('app.auto.risk')}</div>
            <div className="value">{t(`risk.${risk}` as CopyKey)}</div>
          </div>
          <div className="hero-side-card">
            <div className="label">{t('app.invest.shariaBadge')}</div>
            <div className="value num" dir="ltr">2 / 4</div>
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-head">
            <div><h2>{t('app.chartTitle')}</h2><p>{t('app.chartDesc')}</p></div>
            <div className="segmented">
              {ranges.map((option) => (
                <button className={range === option ? 'active' : ''} key={option} type="button" onClick={() => setRange(option)}>{option}</button>
              ))}
            </div>
          </div>
          <GrowthChart data={chartSeries[range]} range={range} />
        </section>
        <section className="card">
          <div className="card-head">
            <div><h2>{t('app.allocationTitle')}</h2><p>{t('app.allocationDesc')}</p></div>
          </div>
          <DonutChart
            values={(Object.keys(allocation) as AssetKey[]).map((key) => allocation[key])}
            colors={(Object.keys(allocation) as AssetKey[]).map((key) => assetColors[key])}
            label={t('app.balance')}
            value={formatMoney(totalBalance, lang)}
          />
          <div className="allocation-list">
            {(Object.keys(allocation) as AssetKey[]).map((key) => (
              <div className="alloc-item" key={key}>
                <span className="dot" style={{ background: assetColors[key] }} />
                <span>{t(`asset.${key}` as CopyKey)}</span>
                <span className="num" dir="ltr">{formatMoney(totalBalance * allocation[key] / 100, lang)}</span>
                <span className="pct num" dir="ltr">{allocation[key]}%</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="quick-grid">
        <button className="quick-card" type="button" onClick={() => notify('toast.deposit')}><span className="icon-box navy"><Icon name="plus" size={18} /></span><span><strong>{t('app.quickDeposit')}</strong><span>InstaPay</span></span></button>
        <button className="quick-card" type="button" onClick={() => notify('toast.withdraw')}><span className="icon-box"><Icon name="minus" size={18} /></span><span><strong>{t('app.quickWithdraw')}</strong><span>24/7</span></span></button>
        <button className="quick-card" type="button" onClick={() => setView('automation')}><span className="icon-box blue"><Icon name="repeat" size={18} /></span><span><strong>{t('app.quickRoundups')}</strong><span>{t('common.enabled')}</span></span></button>
        <button className="quick-card" type="button" onClick={() => setView('automation')}><span className="icon-box"><Icon name="calendar" size={18} /></span><span><strong>{t('app.quickRecurring')}</strong><span>1,500 EGP</span></span></button>
      </section>

      <div className="insights-grid">
        <section className="card">
          <div className="card-head"><div><h2>{t('app.insightsTitle')}</h2><p>{t('app.insightsDesc')}</p></div></div>
          {comparison.map((item) => (
            <div className="compare-row" key={item.label}>
              <span>{item.label}</span>
              <span className="compare-bar"><span className="compare-fill" style={{ width: `${item.width}%`, background: item.color }} /></span>
              <strong className="num" dir="ltr">{item.value}</strong>
            </div>
          ))}
        </section>
        <section className="card">
          <div className="card-head"><div><h2>{t('app.txTitle')}</h2><p>{t('app.txDesc')}</p></div><button className="btn btn-ghost btn-sm" type="button" onClick={() => setView('transactions')}>{t('common.viewAll')}</button></div>
          <TxTable t={t} lang={lang} items={transactions.slice(0, 4)} />
        </section>
      </div>
    </>
  )
}

function Portfolio({ t, lang, risk, setRisk, notify }: { t: T; lang: Lang; risk: Risk; setRisk: (risk: Risk) => void; notify: Notify }) {
  const riskOptions: Risk[] = ['conservative', 'balanced', 'growth']
  const allocation = allocations[risk]

  return (
    <>
      <div className="app-heading">
        <div><h1>{t('app.portfolioTitle')}</h1><p>{t('app.portfolioDesc')}</p></div>
        <span className="badge badge-neutral num" dir="ltr">{formatMoney(totalBalance, lang)}</span>
      </div>
      <div className="asset-grid">
        {assets.map((asset) => {
          const weight = Math.round(asset.amount / totalBalance * 100)
          return (
            <article className="card asset-card" key={asset.key} style={{ '--accent': asset.color } as CSSProperties}>
              <div className="asset-top">
                <span className="asset-icon"><Icon name={asset.key === 'treasury' ? 'bank' : asset.key === 'gold' ? 'gold' : asset.key === 'equity' ? 'chart' : 'card'} size={21} /></span>
                <span className="badge badge-success num" dir="ltr">+{asset.returnRate}%</span>
              </div>
              <h3>{t(`asset.${asset.key}` as CopyKey)}</h3>
              <div className="asset-amount num" dir="ltr">{formatMoney(asset.amount, lang)}</div>
              <div className="asset-meta">
                <span>{t('app.invested')} <strong className="num" dir="ltr">+{formatMoney(asset.returnAmount, lang)}</strong></span>
                <span>{t('app.weight')} <strong className="num" dir="ltr">{weight}%</strong></span>
              </div>
              <div className="progress"><span style={{ width: `${weight}%` }} /></div>
            </article>
          )
        })}
      </div>
      <section className="card" style={{ marginTop: '1.25rem' }}>
        <div className="card-head">
          <div><h2>{t('app.rebalance')}</h2><p>{t('app.auto.riskDesc')}</p></div>
          <button className="btn btn-primary btn-sm" type="button" onClick={() => notify('toast.rebalance')}>{t('common.save')}</button>
        </div>
        <div className="segmented" style={{ marginBottom: '1.5rem' }}>
          {riskOptions.map((option) => (
            <button className={risk === option ? 'active' : ''} key={option} type="button" onClick={() => setRisk(option)}>{t(`risk.${option}` as CopyKey)}</button>
          ))}
        </div>
        <div className="alloc-bar">
          {(Object.keys(allocation) as AssetKey[]).map((key) => (
            <span key={key} className="alloc-segment" style={{ width: `${allocation[key]}%`, background: assetColors[key] }} />
          ))}
        </div>
        <div className="alloc-legend">
          {(Object.keys(allocation) as AssetKey[]).map((key) => (
            <div className="alloc-item" key={key}>
              <span className="dot" style={{ background: assetColors[key] }} />
              <span>{t(`asset.${key}` as CopyKey)}</span>
              <strong className="num" dir="ltr">{allocation[key]}%</strong>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

function Investments({ t, lang, notify }: { t: T; lang: Lang; notify: Notify }) {
  const [shariaOnly, setShariaOnly] = useState(false)
  const visible = shariaOnly ? products.filter((product) => product.sharia) : products

  return (
    <>
      <div className="app-heading">
        <div><h1>{t('app.investTitle')}</h1><p>{t('app.investDesc')}</p></div>
        <div className="segmented">
          <button className={!shariaOnly ? 'active' : ''} type="button" onClick={() => setShariaOnly(false)}>{t('common.all')}</button>
          <button className={shariaOnly ? 'active' : ''} type="button" onClick={() => setShariaOnly(true)}>{t('app.invest.shariaFilter')}</button>
        </div>
      </div>
      <div className="product-grid">
        {visible.map((product) => (
          <article className="card product-card" key={product.id} style={{ '--accent': product.accent } as CSSProperties}>
            <div className="product-top">
              <span className="product-icon"><Icon name={product.icon} size={22} /></span>
              {product.sharia && <span className="badge badge-success">{t('app.invest.shariaBadge')}</span>}
            </div>
            <h3>{t(product.nameKey)}</h3>
            <p>{t(product.descKey)}</p>
            <div className="product-metrics">
              <div><div className="label">{t('app.invest.yield')}</div><div className="value num" dir="ltr">{product.yield}</div></div>
              <div><div className="label">{t('app.invest.min')}</div><div className="value num" dir="ltr">{formatMoney(product.min, lang)}</div></div>
              <div><div className="label">{t('app.invest.risk')}</div><div className="value">{t(`common.${product.risk}` as CopyKey)}</div></div>
            </div>
            <button className="btn btn-primary btn-sm" type="button" onClick={() => notify('toast.invested')}>{t('app.invest.action')}</button>
          </article>
        ))}
      </div>
    </>
  )
}

function Transactions({ t, lang }: { t: T; lang: Lang }) {
  const [filter, setFilter] = useState<'all' | TxKey>('all')
  const filters: Array<'all' | TxKey> = ['all', 'deposit', 'withdraw', 'yield', 'buy', 'income']
  const items = filter === 'all' ? transactions : transactions.filter((tx) => tx.type === filter)

  return (
    <>
      <div className="app-heading">
        <div><h1>{t('nav.transactions')}</h1><p>{t('app.txDesc')}</p></div>
      </div>
      <div className="segmented" style={{ marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {filters.map((option) => (
          <button className={filter === option ? 'active' : ''} key={option} type="button" onClick={() => setFilter(option)}>{option === 'all' ? t('common.all') : t(txMeta[option].label)}</button>
        ))}
      </div>
      <section className="card table-card"><TxTable t={t} lang={lang} items={items} /></section>
    </>
  )
}

function Automation({ t, lang, risk, setRisk, roundUps, setRoundUps, sweep, setSweep, notify }: { t: T; lang: Lang; risk: Risk; setRisk: (risk: Risk) => void; roundUps: boolean; setRoundUps: (value: boolean) => void; sweep: boolean; setSweep: (value: boolean) => void; notify: Notify }) {
  const [amount, setAmount] = useState(1500)
  const [frequency, setFrequency] = useState<'weekly' | 'monthly'>('monthly')
  const riskOptions: Risk[] = ['conservative', 'balanced', 'growth']
  const annual = 0.17
  const periods = 36
  const monthlyRate = annual / 12
  const perMonth = frequency === 'monthly' ? amount : amount * 52 / 12
  const contributions = Math.round(perMonth * periods)
  const future = Math.round(perMonth * ((Math.pow(1 + monthlyRate, periods) - 1) / monthlyRate))

  return (
    <>
      <div className="app-heading">
        <div><h1>{t('app.autoTitle')}</h1><p>{t('app.autoDesc')}</p></div>
      </div>
      <div className="automation-grid">
        <div className="control-stack">
          <section className="card">
            <div className="card-head"><div><h2>{t('app.auto.risk')}</h2><p>{t('app.auto.riskDesc')}</p></div></div>
            <div className="segmented">
              {riskOptions.map((option) => (
                <button className={risk === option ? 'active' : ''} key={option} type="button" onClick={() => setRisk(option)}>{t(`risk.${option}` as CopyKey)}</button>
              ))}
            </div>
          </section>
          <section className="card">
            <div className="card-head"><div><h2>{t('app.quickRecurring')}</h2><p>{t('app.autoDesc')}</p></div></div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="recurring-amount">{t('app.auto.amount')}</label>
                <input id="recurring-amount" type="number" min="100" step="100" value={amount} onChange={(event) => setAmount(Number(event.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="recurring-frequency">{t('app.auto.freq')}</label>
                <select id="recurring-frequency" value={frequency} onChange={(event) => setFrequency(event.target.value as 'weekly' | 'monthly')}>
                  <option value="weekly">{t('app.auto.weekly')}</option>
                  <option value="monthly">{t('app.auto.monthly')}</option>
                </select>
              </div>
            </div>
            <div style={{ marginTop: '1.25rem' }}>
              <button className="btn btn-success" type="button" onClick={() => notify('toast.saved')}>{t('app.auto.create')}</button>
            </div>
          </section>
          <section className="card">
            <div className="toggle-row">
              <div><strong>{t('app.auto.roundTitle')}</strong><p>{t('app.auto.roundDesc')}</p></div>
              <button className={`switch ${roundUps ? 'on' : ''}`} type="button" role="switch" aria-checked={roundUps} aria-label={t('app.auto.roundTitle')} onClick={() => { setRoundUps(!roundUps); notify('toast.roundups') }} />
            </div>
            <div className="toggle-row">
              <div><strong>{t('app.auto.sweepTitle')}</strong><p>{t('app.auto.sweepDesc')}</p></div>
              <button className={`switch ${sweep ? 'on' : ''}`} type="button" role="switch" aria-checked={sweep} aria-label={t('app.auto.sweepTitle')} onClick={() => { setSweep(!sweep); notify('toast.sweep') }} />
            </div>
          </section>
        </div>
        <section className="card">
          <div className="card-head"><div><h2>{t('app.auto.projection')}</h2><p>{t('app.auto.projectionDesc')}</p></div></div>
          <div className="projection-total num" dir="ltr">{formatMoney(future, lang)}</div>
          <div className="projection-breakdown">
            <div><span>{t('app.invested')}</span><strong className="num" dir="ltr">{formatMoney(contributions, lang)}</strong></div>
            <div><span>{t('app.return')}</span><strong className="num" dir="ltr">+{formatMoney(future - contributions, lang)}</strong></div>
            <div><span>{t('app.auto.freq')}</span><strong>{frequency === 'monthly' ? t('app.auto.monthly') : t('app.auto.weekly')}</strong></div>
          </div>
          <div className="market-note" style={{ marginTop: '1.5rem' }}><Icon name="info" size={17} /><span>{t('landing.footer.disclaimer')}</span></div>
        </section>
      </div>
    </>
  )
}

function Verification({ t, kycVerified, onStartScan }: { t: T; kycVerified: boolean; onStartScan: () => void }) {
  const steps = [
    { title: 'app.kyc.step1', desc: 'app.kyc.step1Desc' },
    { title: 'app.kyc.step2', desc: 'app.kyc.step2Desc' },
    { title: 'app.kyc.step3', desc: 'app.kyc.step3Desc' },
    { title: 'app.kyc.step4', desc: 'app.kyc.step4Desc' },
  ] as const

  return (
    <>
      <div className="app-heading"><div><h1>{t('app.kycTitle')}</h1><p>{t('app.kycDesc')}</p></div></div>
      <div className="kyc-layout">
        <section className="card">
          <div className="card-head"><div><h2>{t('app.kyc.step2')}</h2><p>{t('app.kyc.step2Desc')}</p></div></div>
          <div className="kyc-steps">
            {steps.map((step, index) => {
              const done = kycVerified || index < 2
              return (
                <div className={`kyc-step ${done ? 'done' : ''}`} key={step.title}>
                  <span className="step-number">{done ? <Icon name="check" size={16} /> : index + 1}</span>
                  <div><strong>{t(step.title)}</strong><p>{t(step.desc)}</p></div>
                </div>
              )
            })}
          </div>
          <div style={{ marginTop: '1.5rem' }}>
            <button className="btn btn-primary" type="button" onClick={onStartScan}>{kycVerified ? t('app.kyc.done') : t('app.kyc.start')}</button>
          </div>
        </section>
        <section className="card status-card">
          <div className="status-ring"><Icon name={kycVerified ? 'check' : 'scan'} size={42} /></div>
          <h3>{kycVerified ? t('app.kyc.done') : t('app.kyc.status')}</h3>
          <p>{kycVerified ? t('app.kyc.step4Desc') : t('app.kyc.step3Desc')}</p>
          <div style={{ marginTop: '1.5rem' }}><span className={`badge ${kycVerified ? 'badge-success' : 'badge-info'}`}>{kycVerified ? t('common.enabled') : t('app.tx.pending')}</span></div>
        </section>
      </div>
    </>
  )
}

function Settings({ t, lang, setLang, dark, setDark, notifications, setNotifications, biometric, setBiometric, onSignOut }: { t: T; lang: Lang; setLang: (lang: Lang) => void; dark: boolean; setDark: (dark: boolean) => void; notifications: boolean; setNotifications: (value: boolean) => void; biometric: boolean; setBiometric: (value: boolean) => void; onSignOut: () => void }) {
  return (
    <>
      <div className="app-heading"><div><h1>{t('app.settingsTitle')}</h1><p>{t('app.settingsDesc')}</p></div></div>
      <div className="settings-list">
        <div className="setting-row">
          <div><strong>{t('app.settings.language')}</strong><p>{lang === 'ar' ? t('common.arabic') : t('common.english')}</p></div>
          <LanguageSwitch lang={lang} setLang={setLang} />
        </div>
        <div className="setting-row">
          <div><strong>{t('app.settings.appearance')}</strong><p>{dark ? t('common.darkMode') : t('common.lightMode')}</p></div>
          <button className={`switch ${dark ? 'on' : ''}`} type="button" role="switch" aria-checked={dark} aria-label={t('app.settings.appearance')} onClick={() => setDark(!dark)} />
        </div>
        <div className="setting-row">
          <div><strong>{t('app.settings.notifications')}</strong><p>{t('app.insightsDesc')}</p></div>
          <button className={`switch ${notifications ? 'on' : ''}`} type="button" role="switch" aria-checked={notifications} aria-label={t('app.settings.notifications')} onClick={() => setNotifications(!notifications)} />
        </div>
        <div className="setting-row">
          <div><strong>{t('app.settings.biometric')}</strong><p>{t('app.kyc.step3Desc')}</p></div>
          <button className={`switch ${biometric ? 'on' : ''}`} type="button" role="switch" aria-checked={biometric} aria-label={t('app.settings.biometric')} onClick={() => setBiometric(!biometric)} />
        </div>
        <div className="setting-row">
          <div><strong>{t('app.settings.security')}</strong><p>{t('landing.compliance.c3')}</p></div>
          <span className="badge badge-success"><Icon name="lock" size={14} />256-bit</span>
        </div>
        <div className="setting-row">
          <div><strong>{t('nav.landing')}</strong><p>{t('landing.hero.trust')}</p></div>
          <button className="btn btn-ghost btn-sm" type="button" onClick={onSignOut}>{t('app.settings.signOut')}</button>
        </div>
      </div>
    </>
  )
}

function AppShell(props: {
  t: T
  lang: Lang
  view: AppView
  setView: (view: View) => void
  setLang: (lang: Lang) => void
  dark: boolean
  setDark: (dark: boolean) => void
  risk: Risk
  setRisk: (risk: Risk) => void
  range: ChartRange
  setRange: (range: ChartRange) => void
  notify: Notify
  kycVerified: boolean
  onStartScan: () => void
  roundUps: boolean
  setRoundUps: (value: boolean) => void
  sweep: boolean
  setSweep: (value: boolean) => void
  notifications: boolean
  setNotifications: (value: boolean) => void
  biometric: boolean
  setBiometric: (value: boolean) => void
  showFaceModal: boolean
  onCloseScan: () => void
  onCompleteScan: () => void
}) {
  const { t, lang, view, setView, setLang, dark, setDark, risk, setRisk, range, setRange, notify, kycVerified, onStartScan, roundUps, setRoundUps, sweep, setSweep, notifications, setNotifications, biometric, setBiometric, showFaceModal, onCloseScan, onCompleteScan } = props

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><Brand t={t} /></div>
        <nav className="sidebar-nav">
          {mainNav.map((item) => (
            <button className={`nav-item ${view === item.view ? 'active' : ''}`} key={item.view} type="button" onClick={() => setView(item.view)}>
              <Icon name={item.icon} size={19} /><span>{t(item.label)}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <div className="sidebar-footer">
          <Icon name="shield" size={18} />
          <strong>{t('landing.compliance.c1')}</strong>
          <span>{t('landing.hero.trust')}</span>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-title">{t(`nav.${view}` as CopyKey)}</div>
          <div className="topbar-actions">
            <LanguageSwitch lang={lang} setLang={setLang} />
            <button className="btn btn-icon" type="button" aria-label={dark ? t('common.lightMode') : t('common.darkMode')} onClick={() => setDark(!dark)}><Icon name={dark ? 'sun' : 'moon'} size={18} /></button>
            <button className="btn btn-icon notification-dot" type="button" aria-label={t('app.settings.notifications')} onClick={() => setView('settings')}><Icon name="bell" size={18} /></button>
            <button className="avatar" type="button" aria-label={t('nav.settings')} onClick={() => setView('settings')}>EM</button>
          </div>
        </header>
        <main className="app-content">
          {view === 'overview' && <Overview t={t} lang={lang} range={range} setRange={setRange} risk={risk} notify={notify} setView={setView} />}
          {view === 'portfolio' && <Portfolio t={t} lang={lang} risk={risk} setRisk={setRisk} notify={notify} />}
          {view === 'investments' && <Investments t={t} lang={lang} notify={notify} />}
          {view === 'transactions' && <Transactions t={t} lang={lang} />}
          {view === 'automation' && <Automation t={t} lang={lang} risk={risk} setRisk={setRisk} roundUps={roundUps} setRoundUps={setRoundUps} sweep={sweep} setSweep={setSweep} notify={notify} />}
          {view === 'verification' && <Verification t={t} kycVerified={kycVerified} onStartScan={onStartScan} />}
          {view === 'settings' && <Settings t={t} lang={lang} setLang={setLang} dark={dark} setDark={setDark} notifications={notifications} setNotifications={setNotifications} biometric={biometric} setBiometric={setBiometric} onSignOut={() => setView('landing')} />}
        </main>
      </div>

      {showFaceModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={t('app.kyc.modalTitle')}>
          <div className="modal">
            <div className="modal-head">
              <div><h2>{t('app.kyc.modalTitle')}</h2><p>{t('app.kyc.modalDesc')}</p></div>
              <button className="btn btn-icon" type="button" aria-label={t('common.close')} onClick={onCloseScan}><Icon name="close" size={18} /></button>
            </div>
            <div className="scan-frame"><Icon name="scan" size={64} /></div>
            <button className="btn btn-success" type="button" style={{ width: '100%' }} onClick={onCompleteScan}>{t('app.kyc.scan')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => readStored<Lang>('aura.lang', 'ar'))
  const [dark, setDark] = useState<boolean>(() => readStored<boolean>('aura.dark', false))
  const [view, setView] = useState<View>('landing')
  const [risk, setRisk] = useState<Risk>(() => readStored<Risk>('aura.risk', 'balanced'))
  const [range, setRange] = useState<ChartRange>('1M')
  const [roundUps, setRoundUps] = useState(true)
  const [sweep, setSweep] = useState(true)
  const [notifications, setNotifications] = useState(true)
  const [biometric, setBiometric] = useState(true)
  const [kycVerified, setKycVerified] = useState(false)
  const [showFaceModal, setShowFaceModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const t = useMemo(() => makeTranslator(lang), [lang])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    window.localStorage.setItem('aura.lang', JSON.stringify(lang))
  }, [lang])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#080e1a' : '#0A1128')
    window.localStorage.setItem('aura.dark', JSON.stringify(dark))
  }, [dark])

  useEffect(() => {
    window.localStorage.setItem('aura.risk', JSON.stringify(risk))
  }, [risk])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useLayoutEffect(() => {
    const selector = [
      '.ref-hero-copy',
      '.ref-showcase-card',
      '.ref-obsidian',
      '.ref-strip-inner',
      '.ref-section-head',
      '.ref-feature-card',
      '.ref-step',
      '.ref-security',
      '.ref-reviews-head',
      '.ref-review',
      '.ref-cta-inner',
      '.ref-footer-inner',
      '.app-heading',
      '.balance-hero',
      '.quick-card',
      '.card',
      '.setting-row',
    ].join(',')
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(selector))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !('IntersectionObserver' in window)) {
      nodes.forEach((node) => node.classList.add('is-visible'))
      return
    }
    nodes.forEach((node) => node.classList.add('reveal'))
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-visible')
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' })
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [view])

  const notify: Notify = (key) => setToast(t(key))

  const navigate = (next: View) => {
    setView(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      {view === 'landing' ? (
        <LandingPage t={t} lang={lang} setLang={setLang} dark={dark} setDark={setDark} risk={risk} setRisk={setRisk} onOpenApp={() => navigate('overview')} />
      ) : (
        <AppShell
          t={t}
          lang={lang}
          view={view}
          setView={navigate}
          setLang={setLang}
          dark={dark}
          setDark={setDark}
          risk={risk}
          setRisk={setRisk}
          range={range}
          setRange={setRange}
          notify={notify}
          kycVerified={kycVerified}
          onStartScan={() => setShowFaceModal(true)}
          roundUps={roundUps}
          setRoundUps={setRoundUps}
          sweep={sweep}
          setSweep={setSweep}
          notifications={notifications}
          setNotifications={setNotifications}
          biometric={biometric}
          setBiometric={setBiometric}
          showFaceModal={showFaceModal}
          onCloseScan={() => setShowFaceModal(false)}
          onCompleteScan={() => {
            setKycVerified(true)
            setShowFaceModal(false)
            notify('toast.kyc')
          }}
        />
      )}
      {toast && <div className="toast" role="status"><Icon name="check" size={17} />{toast}</div>}
    </>
  )
}
