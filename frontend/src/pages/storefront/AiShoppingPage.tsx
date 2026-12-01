import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Check,
  ChevronRight,
  LoaderCircle,
  MessageCircle,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from 'lucide-react'
import { ProductCard } from '@/components/storefront/ProductCard'
import { Button } from '@/components/ui/button'
import { useShopEngagement } from '@/context/ShopEngagementContext'
import { brandService } from '@/services/brand.service'
import { productService } from '@/services/product.service'
import { resolveBrandLogoUrl } from '@/lib/brandLogo'
import type { Brand } from '@/types/brand.types'
import type { Product } from '@/types/product.types'
import { SeoHead } from '@/components/seo/SeoHead'

type SortMode = 'best' | 'new' | 'price'
type AssistantMessage = { role: 'assistant' | 'user'; text: string }

const POPULAR_PROMPTS = [
  'Winter outerwear under $200',
  'Minimalist desk lamp',
  'Best-selling electronics',
  'Everyday leather bag',
]

function BrandChip({ brand, active, onClick }: { brand: Brand; active: boolean; onClick: () => void }) {
  const [failed, setFailed] = useState(false)
  const logoUrl = resolveBrandLogoUrl(brand.name, brand.logo_url, brand.website)

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-w-0 items-center gap-2 rounded-2xl border px-3 py-2 text-left transition-all ${
        active
          ? 'border-primary/40 bg-primary/10 text-primary shadow-sm'
          : 'border-border/80 bg-card hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/5'
      }`}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-background p-1">
        {logoUrl && !failed ? (
          <img src={logoUrl} alt="" className="h-full w-full object-contain" onError={() => setFailed(true)} />
        ) : (
          <Tag className="h-3.5 w-3.5 text-primary" />
        )}
      </span>
      <span className="min-w-0 truncate text-xs font-bold">{brand.name}</span>
      {active && <Check className="ml-auto h-3.5 w-3.5 shrink-0" />}
    </button>
  )
}

export function AiShoppingPage() {
  const { t } = useShopEngagement()
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [products, setProducts] = useState<Product[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [totalProducts, setTotalProducts] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [sortMode, setSortMode] = useState<SortMode>('best')
  const [assistantInput, setAssistantInput] = useState('')
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      role: 'assistant',
      text: 'Tell me what you are looking for, and I will find the best TYUSHOP products for you.',
    },
  ])

  const currentQuery = searchParams.get('q') || ''
  const currentBrand = searchParams.get('brand') || ''

  useEffect(() => {
    setQuery(currentQuery)
  }, [currentQuery])

  useEffect(() => {
    let cancelled = false
    brandService
      .getBrands({ per_page: 8, is_active: true, sort_by: 'products_count', sort_direction: 'desc' }, { public: true })
      .then((response) => {
        if (!cancelled) setBrands(response.data || [])
      })
      .catch(() => {
        if (!cancelled) setBrands([])
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError(null)

    const params: Record<string, string | number> = {
      page: 1,
      per_page: 12,
      view: 'card',
      status: 'active',
      sort_by: sortMode === 'price' ? 'selling_price' : sortMode === 'new' ? 'created_at' : 'random',
      sort_direction: sortMode === 'price' ? 'asc' : 'desc',
      random_seed: 'ai-shopping-workspace',
    }
    if (currentQuery) params.search = currentQuery
    if (currentBrand) params.brand = currentBrand

    productService
      .getProducts(params as any, { public: true, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return
        setProducts(response.data || [])
        setTotalProducts(response.meta?.total || response.data?.length || 0)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setProducts([])
        setTotalProducts(0)
        setLoadError(t('We could not load these recommendations.', 'មិនអាចទាញយកការណែនាំទាំងនេះបានទេ។'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [currentBrand, currentQuery, sortMode, t])

  const visibleBrands = useMemo(() => brands.slice(0, 5), [brands])

  const updateQuery = (value: string, addMessage = true) => {
    const cleaned = value.trim()
    const next = new URLSearchParams(searchParams)
    if (cleaned) next.set('q', cleaned)
    else next.delete('q')
    next.delete('page')
    setSearchParams(next)
    if (addMessage && cleaned) {
      setMessages((current) => [
        ...current,
        { role: 'user', text: cleaned },
        { role: 'assistant', text: `I am searching TYUSHOP for “${cleaned}”. You can refine the results by brand or price.` },
      ])
    }
  }

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    updateQuery(query)
  }

  const handlePrompt = (prompt: string) => {
    setQuery(prompt)
    updateQuery(prompt)
  }

  const handleBrandChange = (brand: Brand) => {
    const next = new URLSearchParams(searchParams)
    if (currentBrand === brand.name) next.delete('brand')
    else next.set('brand', brand.name)
    next.delete('page')
    setSearchParams(next)
  }

  const handleAssistantSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!assistantInput.trim()) return
    const value = assistantInput.trim()
    setAssistantInput('')
    setQuery(value)
    updateQuery(value)
  }

  return (
    <>
      <SeoHead
        title="AI Shopping Assistant | TYUSHOP Cambodia"
        description="Describe what you need and let TYUSHOP AI help you discover products from trusted Cambodia marketplace sellers."
        path="/ai-shopping"
        noIndex={false}
      />

      <main className="min-h-[calc(100vh-12rem)] bg-gradient-to-b from-primary/[0.035] via-background to-background">
        <div className="container mx-auto px-3 py-6 sm:px-4 sm:py-8 lg:py-10">
          <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.16em] text-primary">
                <Sparkles className="h-3.5 w-3.5" /> TYUSHOP AI
              </div>
              <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">{t('Shop smarter with AI', 'ទិញឆ្លាតវៃជាមួយ AI')}</h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t('Describe a product, style, or budget and discover a curated shortlist from TYUSHOP sellers.', 'ពិពណ៌នាផលិតផល រចនាបថ ឬថវិកា ហើយស្វែងរកទំនិញដែលបានជ្រើសរើសពីអ្នកលក់ TYUSHOP។')}</p>
            </div>
            <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline">
              {t('Browse full catalog', 'មើលកាតាឡុកទាំងអស់')} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <section className="min-w-0">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 rounded-2xl border border-primary/15 bg-card p-2 shadow-sm focus-within:border-primary/40 focus-within:ring-4 focus-within:ring-primary/10">
                <Search className="ml-2 h-5 w-5 shrink-0 text-muted-foreground" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('What are you looking for?', 'តើអ្នកកំពុងស្វែងរកអ្វី?')} className="h-11 min-w-0 flex-1 bg-transparent px-1 text-sm text-foreground outline-none placeholder:text-muted-foreground" />
                <Button type="submit" className="h-11 rounded-xl px-4 font-bold"><Search className="mr-2 h-4 w-4" />{t('Find products', 'ស្វែងរកទំនិញ')}</Button>
              </form>

              <div className="mt-3 flex flex-wrap gap-2">
                {POPULAR_PROMPTS.map((prompt) => (
                  <button key={prompt} type="button" onClick={() => handlePrompt(prompt)} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:-translate-y-0.5 hover:border-primary/30 hover:text-primary">
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="mt-7 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black sm:text-lg">{currentQuery ? `Results for “${currentQuery}”` : 'Recommended for you'}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">{totalProducts} products matched</p>
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 text-xs">
                  <SlidersHorizontal className="ml-1.5 h-3.5 w-3.5 text-muted-foreground" />
                  {(['best', 'new', 'price'] as SortMode[]).map((mode) => (
                    <button key={mode} type="button" onClick={() => setSortMode(mode)} className={`rounded-lg px-2.5 py-1.5 font-bold transition ${sortMode === mode ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                      {mode === 'best' ? 'Best match' : mode === 'new' ? 'Newest' : 'Lowest price'}
                    </button>
                  ))}
                </div>
              </div>

              {visibleBrands.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-[0.12em] text-muted-foreground">Popular brands</h3>
                    <Link to="/brands" className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">All brands <ChevronRight className="h-3.5 w-3.5" /></Link>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
                    {visibleBrands.map((brand) => <BrandChip key={brand.id} brand={brand} active={currentBrand === brand.name} onClick={() => handleBrandChange(brand)} />)}
                  </div>
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-2 gap-3 pt-5 md:grid-cols-3 xl:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, index) => <div key={index} className="aspect-[0.78] animate-pulse rounded-2xl bg-muted" />)}
                </div>
              ) : loadError ? (
                <div className="mt-5 rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6 text-center text-sm text-rose-700 dark:text-rose-300">{loadError}</div>
              ) : products.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
                  <Bot className="mx-auto h-9 w-9 text-primary/60" />
                  <h3 className="mt-3 font-black">No exact matches yet</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Try a broader product name, brand, or budget.</p>
                  <button type="button" onClick={() => { setQuery(''); updateQuery('', false) }} className="mt-4 text-sm font-bold text-primary hover:underline">Clear search</button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-5 md:grid-cols-3 xl:grid-cols-4">
                  {products.map((product) => <ProductCard key={product.id} product={product} />)}
                </div>
              )}
            </section>

            <aside className="flex min-h-[34rem] flex-col overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-xl shadow-primary/10 lg:sticky lg:top-28 lg:h-[calc(100vh-9rem)] lg:max-h-[44rem]">
              <header className="relative shrink-0 overflow-hidden bg-gradient-to-br from-primary via-blue-600 to-indigo-700 px-4 py-4 text-white">
                <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25"><Bot className="h-5 w-5" /></span>
                    <div className="min-w-0"><h2 className="truncate text-sm font-black">TYUSHOP AI Assistant</h2><p className="mt-0.5 text-[11px] text-white/75">Personal shopping guidance</p></div>
                  </div>
                  <Link to="/products" className="rounded-lg p-1.5 text-white/75 hover:bg-white/15 hover:text-white" aria-label="Close AI shopping page"><X className="h-4 w-4" /></Link>
                </div>
              </header>

              <div className="shrink-0 border-b border-border/70 bg-card px-3 py-3">
                <p className="mb-2 text-xs font-black text-muted-foreground">Try asking</p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_PROMPTS.slice(0, 3).map((prompt) => <button key={prompt} type="button" onClick={() => handlePrompt(prompt)} className="rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold text-muted-foreground hover:border-primary/30 hover:text-primary">{prompt}</button>)}
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-muted/20 to-background p-3">
                {messages.map((message, index) => (
                  <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[92%] rounded-2xl px-3 py-2.5 text-xs leading-5 shadow-sm ${message.role === 'user' ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md border border-border/80 bg-card text-foreground'}`}>
                      {message.text}
                    </div>
                  </div>
                ))}
                {products.length > 0 && <div className="rounded-2xl border border-primary/15 bg-card p-3 text-xs leading-5 text-muted-foreground"><MessageCircle className="mr-1.5 inline h-3.5 w-3.5 text-primary" />I found <strong className="text-foreground">{products.length}</strong> visible matches. Open a card to view details or add it to your cart.</div>}
              </div>

              <form onSubmit={handleAssistantSubmit} className="shrink-0 border-t border-border/70 bg-card p-2.5">
                <div className="flex items-center gap-1.5 rounded-xl border border-primary/25 bg-background p-1 shadow-inner focus-within:ring-2 focus-within:ring-primary/15">
                  <input value={assistantInput} onChange={(event) => setAssistantInput(event.target.value)} placeholder="Ask TYUSHOP AI…" className="h-8 min-w-0 flex-1 bg-transparent px-2 text-xs outline-none placeholder:text-muted-foreground" />
                  <button type="submit" disabled={!assistantInput.trim()} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:opacity-40" aria-label="Send to TYUSHOP AI"><Send className="h-3.5 w-3.5" /></button>
                </div>
                <p className="mt-1 px-1 text-[10px] text-muted-foreground">AI suggestions use the current TYUSHOP catalog.</p>
              </form>
            </aside>
          </div>
        </div>
      </main>
    </>
  )
}
