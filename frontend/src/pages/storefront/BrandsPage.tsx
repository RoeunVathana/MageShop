import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  Package,
  Globe,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Search,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  Image as ImageIcon,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { brandService } from '@/services/brand.service'
import { authService } from '@/services/auth.service'
import type { Brand } from '@/types/brand.types'
import { useShopEngagement } from '@/context/ShopEngagementContext'
import { SeoHead } from '@/components/seo/SeoHead'
import { resolveBrandLogoUrl } from '@/lib/brandLogo'

// Rich visual showcase covers and aesthetic metadata for each brand
const BRAND_VISUAL_PRESETS: Record<
  string,
  {
    cover: string
    tags: string[]
    rating: number
    flag: string
    shortCountry: string
  }
> = {
  apple: {
    cover: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80',
    tags: ['MacBook Pro', 'Apple Silicon', 'Watch Ultra'],
    rating: 4.9,
    flag: '🇺🇸',
    shortCountry: 'USA',
  },
  lenovo: {
    cover: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop&q=80',
    tags: ['ThinkPad X1', 'Business Laptops', 'Yoga Series'],
    rating: 4.9,
    flag: '🇨🇳',
    shortCountry: 'China',
  },
  dell: {
    cover: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800&auto=format&fit=crop&q=80',
    tags: ['XPS Laptops', 'Precision Workstations', 'Business Computing'],
    rating: 4.9,
    flag: '🇺🇸',
    shortCountry: 'USA',
  },
  asus: {
    cover: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=800&auto=format&fit=crop&q=80',
    tags: ['ROG Gaming', 'Creator Laptops', 'Pro Hardware'],
    rating: 4.9,
    flag: '🇹🇼',
    shortCountry: 'Taiwan',
  },
  acer: {
    cover: 'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=800&auto=format&fit=crop&q=80',
    tags: ['Swift Laptops', 'Gaming Monitors', 'Everyday Tech'],
    rating: 4.9,
    flag: '🇹🇼',
    shortCountry: 'Taiwan',
  },
  sennheiser: {
    cover: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
    tags: ['Precision Audio', 'Studio Headphones', 'Wireless Sound'],
    rating: 4.9,
    flag: '🇩🇪',
    shortCountry: 'Germany',
  },
  sony: {
    cover: 'https://images.unsplash.com/photo-1545127398-14699f92334b?w=800&auto=format&fit=crop&q=80',
    tags: ['Pro Audio', 'Noise Cancelling', 'WH-1000XM5'],
    rating: 4.9,
    flag: '🇯🇵',
    shortCountry: 'Japan',
  },
  samsung: {
    cover: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800&auto=format&fit=crop&q=80',
    tags: ['Galaxy S24 AI', 'AMOLED', 'Smart Tech'],
    rating: 4.8,
    flag: '🇰🇷',
    shortCountry: 'S. Korea',
  },
  nike: {
    cover: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800&auto=format&fit=crop&q=80',
    tags: ['Alphafly Racing', 'Marathon', 'Sportswear'],
    rating: 4.9,
    flag: '🇺🇸',
    shortCountry: 'USA',
  },
  anker: {
    cover: 'https://images.unsplash.com/photo-1609081219090-a6d81d3085bf?w=800&auto=format&fit=crop&q=80',
    tags: ['PowerLine Cables', 'GaN Fast Charge', 'Power Banks'],
    rating: 4.9,
    flag: '🇺🇸',
    shortCountry: 'USA',
  },
  xiaomi: {
    cover: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800&auto=format&fit=crop&q=80',
    tags: ['Silent Mouse', 'Wireless Peripherals', 'Smart IoT'],
    rating: 4.8,
    flag: '🇨🇳',
    shortCountry: 'China',
  },
  jbl: {
    cover: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&auto=format&fit=crop&q=80',
    tags: ['JBL Pro Sound', 'IP67 Waterproof', 'GO 3 Speaker'],
    rating: 4.9,
    flag: '🇺🇸',
    shortCountry: 'USA',
  },
  dji: {
    cover: 'https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800&auto=format&fit=crop&q=80',
    tags: ['Mini 4 Pro', '4K HDR Drones', 'Gimbal Video'],
    rating: 4.9,
    flag: '🇨🇳',
    shortCountry: 'China',
  },
  megabasics: {
    cover: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=800&auto=format&fit=crop&q=80',
    tags: ['Insulated Tumblers', 'Travel Drinkware', 'Everyday Goods'],
    rating: 4.8,
    flag: '🇰🇭',
    shortCountry: 'Cambodia',
  },
  'aura-silk': {
    cover: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=800&auto=format&fit=crop&q=80',
    tags: ['Artisanal Silk', 'Linen Dresses', 'Luxury Fashion'],
    rating: 4.9,
    flag: '🇰🇭',
    shortCountry: 'Cambodia',
  },
  urbanpulse: {
    cover: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop&q=80',
    tags: ['Athleisure', 'Streetwear', 'Flex Denim'],
    rating: 4.7,
    flag: '🇸🇬',
    shortCountry: 'Singapore',
  },
  'apex-tech': {
    cover: 'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=800&auto=format&fit=crop&q=80',
    tags: ['NVMe Storage', 'Productivity Laptops', 'Peripherals'],
    rating: 4.8,
    flag: '🇹🇼',
    shortCountry: 'Taiwan',
  },
  'lumina-audio': {
    cover: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
    tags: ['Studio Monitors', 'Hi-Res Audio', 'Wireless Earbuds'],
    rating: 4.8,
    flag: '🇯🇵',
    shortCountry: 'Japan',
  },
  'terra-living': {
    cover: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80',
    tags: ['Solid Teak Wood', 'Nordic Furniture', 'Home Decor'],
    rating: 4.9,
    flag: '🇰🇭',
    shortCountry: 'Cambodia',
  },
  'botanica-care': {
    cover: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&auto=format&fit=crop&q=80',
    tags: ['Clean Beauty', 'Organic Skincare', 'French Botanicals'],
    rating: 4.8,
    flag: '🇫🇷',
    shortCountry: 'France',
  },
  'khmercraft-heritage': {
    cover: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=80',
    tags: ['Handmade Crafts', 'Traditional Krama', 'Stone Carving'],
    rating: 4.9,
    flag: '🇰🇭',
    shortCountry: 'Cambodia',
  },
}

// Country Flag helper
const getCountryMeta = (country?: string | null) => {
  const c = String(country || '').toLowerCase()
  if (c.includes('cambodia') || c.includes('khmer')) return { flag: '🇰🇭', label: 'Cambodia' }
  if (c.includes('united states') || c.includes('usa') || c.includes('america')) return { flag: '🇺🇸', label: 'USA' }
  if (c.includes('japan')) return { flag: '🇯🇵', label: 'Japan' }
  if (c.includes('korea')) return { flag: '🇰🇷', label: 'S. Korea' }
  if (c.includes('singapore')) return { flag: '🇸🇬', label: 'Singapore' }
  if (c.includes('taiwan')) return { flag: '🇹🇼', label: 'Taiwan' }
  if (c.includes('china')) return { flag: '🇨🇳', label: 'China' }
  if (c.includes('france')) return { flag: '🇫🇷', label: 'France' }
  if (c.includes('germany')) return { flag: '🇩🇪', label: 'Germany' }
  return { flag: '🌐', label: country || 'Global' }
}

const getBrandFallbackCover = (brandName: string) => {
  const name = brandName.toLowerCase()

  if (name.includes('audio') || name.includes('headphone') || name.includes('sennheiser') || name.includes('bose') || name.includes('jbl') || name.includes('beats') || name.includes('marshall')) {
    return 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80'
  }
  if (name.includes('camera') || name.includes('canon') || name.includes('fujifilm') || name.includes('gopro') || name.includes('insta')) {
    return 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop&q=80'
  }
  if (name.includes('fashion') || name.includes('adidas') || name.includes('nike') || name.includes('puma') || name.includes('zara') || name.includes('uniqlo') || name.includes('levis')) {
    return 'https://images.unsplash.com/photo-1523381294911-8d3cead13475?w=800&auto=format&fit=crop&q=80'
  }
  if (name.includes('home') || name.includes('ikea') || name.includes('dyson') || name.includes('philips') || name.includes('ninja')) {
    return 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&auto=format&fit=crop&q=80'
  }
  return 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop&q=80'
}

const getWebsiteLabel = (website?: string | null) => {
  if (!website) return null
  try {
    return new URL(website).hostname.replace(/^www\./, '')
  } catch {
    return website.replace(/^https?:\/\//, '').replace(/\/$/, '')
  }
}

const shuffleBrands = (items: Brand[]) => {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}

const BRANDS_PER_PAGE = 12

export function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [search, setSearch] = useState('')
  const [selectedCountry, setSelectedCountry] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'featured' | 'name' | 'products'>('featured')
  const [randomOrderIds, setRandomOrderIds] = useState<number[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const { t } = useShopEngagement()

  useEffect(() => {
    brandService
      .getBrands({ per_page: 100, is_active: true })
      .then((res) => {
        const nextBrands = res.data || []
        setBrands(nextBrands)
        setRandomOrderIds(shuffleBrands(nextBrands).map((brand) => brand.id))
      })
      .catch(() => setBrands([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setCurrentPage(1)
  }, [search, selectedCountry, sortBy])

  // Filtered and Sorted Brands
  const filteredBrands = useMemo(() => {
    let result = [...brands]

    // Search filter
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          (b.country && b.country.toLowerCase().includes(q)) ||
          (b.description && b.description.toLowerCase().includes(q)) ||
          b.translations?.some((tr) => tr.name.toLowerCase().includes(q))
      )
    }

    // Country filter
    if (selectedCountry !== 'all') {
      result = result.filter((b) => {
        const c = String(b.country || '').toLowerCase()
        if (selectedCountry === 'cambodia') return c.includes('cambodia')
        if (selectedCountry === 'usa') return c.includes('united states') || c.includes('usa')
        if (selectedCountry === 'japan') return c.includes('japan')
        if (selectedCountry === 'singapore') return c.includes('singapore')
        if (selectedCountry === 'international') return !c.includes('cambodia')
        return true
      })
    }

    // Sorting
    if (sortBy === 'name') {
      result.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortBy === 'products') {
      result.sort((a, b) => (b.products_count || 0) - (a.products_count || 0))
    } else {
      const randomRank = new Map(randomOrderIds.map((id, index) => [id, index]))
      result.sort((a, b) => (randomRank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (randomRank.get(b.id) ?? Number.MAX_SAFE_INTEGER))
    }

    return result
  }, [brands, randomOrderIds, search, selectedCountry, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredBrands.length / BRANDS_PER_PAGE))
  const paginatedBrands = useMemo(() => {
    const start = (currentPage - 1) * BRANDS_PER_PAGE
    return filteredBrands.slice(start, start + BRANDS_PER_PAGE)
  }, [filteredBrands, currentPage])

  const shuffleVisibleBrands = () => {
    setRandomOrderIds(shuffleBrands(brands).map((brand) => brand.id))
    setCurrentPage(1)
  }

  // Get unique countries for filter pills
  const totalPartnerCount = brands.length

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <SeoHead
        title="Brands | TYUSHOP Cambodia"
        description="Discover trusted electronics, fashion, beauty and lifestyle brands available from TYUSHOP marketplace sellers in Cambodia."
        path="/brands"
      />
      {/* Breadcrumbs */}
      <div className="text-xs text-muted-foreground">
        <Link to="/" className="hover:underline hover:text-foreground">
          {t('Home', 'ទំព័រដើម')}
        </Link>{' '}
        /{' '}
        <span className="text-foreground font-semibold">
          {t('Brands', 'ម៉ាកយីហោ')}
        </span>
      </div>

      {/* Hero Header Section */}
      <div className="relative rounded-3xl p-6 md:p-8 bg-gradient-to-r from-blue-900/10 via-indigo-900/10 to-purple-900/10 dark:from-blue-950/40 dark:via-indigo-950/40 dark:to-purple-950/40 border border-border/80 shadow-sm overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{t('Verified Flagship Partners', 'ដៃគូម៉ាកយីហោផ្លូវការ')}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground">
              {t('Official Partner Brands', 'ម៉ាកយីហោដៃគូផ្លូវការ')}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {t(
                'Explore authorized direct manufacturers, premier global tech giants, and artisan Cambodian designers with 100% genuine warranty on TYUSHOP.',
                'ស្វែងរកម៉ាកយីហោបច្ចេកវិទ្យាលំដាប់ពិភពលោក និងអ្នករចនាម៉ូតខ្មែរដែលមានការធានាផ្លូវការ ១០០% លើ TYUSHOP។'
              )}
            </p>

            {/* Value Trust Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-card border shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {t('100% Authentic Guarantee', 'ធានាទំនិញសុទ្ធ ១០០%')}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-card border shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                {t('Official Direct Warranty', 'ការធានាផ្ទាល់ពីរោងចក្រ')}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-card border shadow-xs">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                {totalPartnerCount} {t('Global & Local Brands', 'ម៉ាកយីហោទាំងអស់')}
              </span>
            </div>
          </div>

          <div className="shrink-0 flex md:flex-col items-center justify-center p-5 rounded-2xl bg-card/80 backdrop-blur-md border shadow-sm text-center">
            <span className="text-3xl font-black text-primary">{totalPartnerCount}</span>
            <span className="text-xs font-bold text-muted-foreground mt-0.5">
              {t('Verified Partners', 'ដៃគូផ្លូវការ')}
            </span>
            {authService.isAdmin() && (
              <Link to="/admin/brands" className="mt-3">
                <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1.5">
                  {t('Manage Brands', 'គ្រប់គ្រងម៉ាកយីហោ')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                'Search brands by name, country, or specialty (e.g. Apple, Sony, Nike)...',
                'ស្វែងរកម៉ាកយីហោតាមឈ្មោះ ប្រទេស ឬប្រភេទ...'
              )}
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-muted/40 border border-border focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
            />
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground font-medium hidden sm:inline">
              {t('Sort by:', 'តម្រៀបតាម៖')}
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-xl text-xs bg-muted/40 border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
            >
              <option value="featured">{t('Featured Flagships', 'លំដាប់ពេញនិយម')}</option>
              <option value="name">{t('Alphabetical (A - Z)', 'តាមអក្ខរក្រម (A - Z)')}</option>
              <option value="products">{t('Most Products', 'ចំនួនទំនិញច្រើនបំផុត')}</option>
            </select>
          </div>
        </div>

        {/* Quick Country Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { id: 'all', label: t('All Brands', 'គ្រប់ម៉ាកយីហោ'), icon: '🌐' },
            { id: 'cambodia', label: t('Cambodia 🇰🇭', 'កម្ពុជា 🇰🇭'), icon: '🇰🇭' },
            { id: 'usa', label: t('United States 🇺🇸', 'សហរដ្ឋអាមេរិក 🇺🇸'), icon: '🇺🇸' },
            { id: 'japan', label: t('Japan 🇯🇵', 'ជប៉ុន 🇯🇵'), icon: '🇯🇵' },
            { id: 'singapore', label: t('Singapore 🇸🇬', 'សិង្ហបុរី 🇸🇬'), icon: '🇸🇬' },
            { id: 'international', label: t('International ✈️', 'អន្តរជាតិ ✈️'), icon: '✈️' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setSelectedCountry(pill.id)}
              className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-all text-xs cursor-pointer ${
                selectedCountry === pill.id
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/50 hover:bg-muted text-muted-foreground border border-border/60'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brand Cards Grid */}
      {loading ? (
        <div className="py-24 text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-primary mb-3" />
          <p className="text-xs text-muted-foreground font-semibold">
            {t('Loading verified brand directory...', 'កំពុងទាញយកទិន្នន័យម៉ាកយីហោ...')}
          </p>
        </div>
      ) : filteredBrands.length === 0 ? (
        <div className="text-center py-16 border rounded-3xl bg-card p-8 space-y-3">
          <Award className="w-12 h-12 text-muted-foreground mx-auto" />
          <h3 className="font-bold text-base text-foreground">
            {t('No Matching Brands Found', 'រកមិនឃើញម៉ាកយីហោដែលត្រូវគ្នាឡើយ')}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t(
              'Try clearing your search query or selecting a different country filter.',
              'សូមព្យាយាមលុបពាក្យស្វែងរក ឬជ្រើសរើសប្រទេសផ្សេងទៀត។'
            )}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSearch('')
              setSelectedCountry('all')
            }}
            className="rounded-xl text-xs mt-2"
          >
            {t('Reset All Filters', 'កំណត់តម្រងឡើងវិញ')}
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/70 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <p className="text-xs text-muted-foreground">
              {t('Showing', 'កំពុងបង្ហាញ')} {((currentPage - 1) * BRANDS_PER_PAGE) + 1}-{Math.min(currentPage * BRANDS_PER_PAGE, filteredBrands.length)} {t('of', 'នៃ')} {filteredBrands.length} {t('brands', 'ម៉ាកយីហោ')}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={shuffleVisibleBrands}
              className="h-9 rounded-xl gap-2 text-xs"
            >
              <Shuffle className="h-3.5 w-3.5" />
              {t('Shuffle cards', 'ប្ដូរលំដាប់កាត')}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {paginatedBrands.map((b) => {
            const slugKey = b.slug?.toLowerCase() || b.name.toLowerCase()
            const preset = BRAND_VISUAL_PRESETS[slugKey] || null
            const kmTr = b.translations?.find((t) => t.locale === 'km')
            const countryMeta = getCountryMeta(b.country)

            // Keep square logo assets out of the wide cover banner.
            const coverImage = b.featured_image_url || preset?.cover || getBrandFallbackCover(b.name)
            const brandLogoUrl = resolveBrandLogoUrl(b.name, b.logo_url, b.website)
            const hasUsableLogo = Boolean(brandLogoUrl)
            const websiteLabel = getWebsiteLabel(b.website)

            // Show only API-backed brand metadata in the card.
            const tags = [b.country, websiteLabel].filter((value): value is string => Boolean(value))

            // Product count: use live count, or minimum 1 if catalog item exists
            const itemCount = typeof b.products_count === 'number' && b.products_count > 0 ? b.products_count : null

            return (
              <Link
                key={b.id}
                to={`/products?brand=${encodeURIComponent(b.name)}`}
                className="group block h-full focus:outline-none"
              >
                <div className="h-full min-h-[390px] rounded-[28px] border border-border/70 bg-card overflow-hidden shadow-[0_8px_24px_hsl(222_47%_11%_/_0.06)] hover:border-primary/50 hover:shadow-[0_18px_42px_hsl(222_47%_11%_/_0.14)] transition-all duration-300 flex flex-col group-hover:-translate-y-1">
                  {/* Top Cover Banner */}
                  <div className="relative h-40 sm:h-44 w-full overflow-hidden bg-muted">
                    <img
                      src={coverImage}
                      alt={b.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      onError={(e) => {
                        ;(e.target as HTMLElement).style.display = 'none'
                      }}
                    />
                    {/* Rich Dark Gradient Overlay for text contrast */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

                    {/* Top Badges: Official Verified & Country Origin */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/60 backdrop-blur-md text-white border border-white/15 shadow-sm">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{b.website ? t('Official site', 'គេហទំព័រផ្លូវការ') : t('Brand', 'ម៉ាក')}</span>
                      </span>

                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/95 dark:bg-slate-900/90 backdrop-blur-md text-foreground border border-border shadow-sm">
                        <span className="text-xs">{countryMeta.flag}</span>
                        <span>{countryMeta.label}</span>
                      </span>
                    </div>

                    {/* Floating Brand Logo Medallion */}
                    <div className="absolute -bottom-6 left-5 z-10">
                      <div className="w-14 h-14 rounded-2xl bg-card border-2 border-background shadow-lg ring-2 ring-primary/20 flex items-center justify-center p-1.5 overflow-hidden group-hover:scale-105 transition-transform duration-200">
                        {hasUsableLogo ? (
                          <img
                            src={brandLogoUrl ?? undefined}
                            alt={b.name}
                            className="w-full h-full object-contain rounded-xl"
                            onError={(e) => {
                              ;(e.target as HTMLElement).style.display = 'none'
                            }}
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent text-primary">
                            <ImageIcon className="h-6 w-6" aria-label={b.name} />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Content Body */}
                  <div className="pt-9 px-5 pb-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      {/* Name and Rating */}
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-black text-base text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5 truncate" aria-label={b.name}>
                          {hasUsableLogo ? (
                            <img
                              src={brandLogoUrl ?? undefined}
                              alt=""
                              loading="lazy"
                              className="h-8 max-w-[9rem] w-auto object-contain object-left"
                              onError={(e) => {
                                ;(e.target as HTMLElement).style.display = 'none'
                              }}
                            />
                          ) : (
                            <ImageIcon className="h-6 w-6 text-primary" aria-hidden="true" />
                          )}
                          <span className="sr-only">{b.name}</span>
                          <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0 fill-blue-500/20" />
                        </h3>
                        {websiteLabel && (
                          <div className="flex max-w-[132px] items-center gap-1 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary shrink-0">
                            <Globe className="h-3 w-3" />
                            <span className="truncate">{websiteLabel}</span>
                          </div>
                        )}
                      </div>

                      {/* Khmer Translation Name if exists */}
                      {kmTr?.name && (
                        <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold truncate">
                          {kmTr.name}
                        </p>
                      )}

                      {/* Description / Slogan */}
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-[1.7] min-h-10">
                        {b.description || t('Premium official partner brand available with nationwide fast delivery.', 'ម៉ាកយីហោដៃគូផ្លូវការជាមួយការដឹកជញ្ជូនរហ័សទូទាំងប្រទេស។')}
                      </p>

                      {b.featured_product_name && (
                        <p className="truncate text-[10px] font-semibold text-primary/80" title={b.featured_product_name}>
                          {t('Featured product:', 'ផលិតផលសំខាន់៖')} {b.featured_product_name}
                        </p>
                      )}

                      {/* Category Specialty Tags */}
                      <div className="flex flex-wrap gap-1.5 pt-2 min-h-7">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground font-medium border border-border/50"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="mt-2 pt-4 border-t border-border/60 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-foreground font-bold text-xs">
                        <Package className="w-3.5 h-3.5 text-primary" />
                        <span>
                          {itemCount !== null
                            ? `${itemCount} ${t('Products', 'ទំនិញ')}`
                            : t('Verified Catalog', 'កាតាឡុកផ្លូវការ')}
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                        <span>{t('View Brand', 'មើលទំនិញ')}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
          </div>

          {totalPages > 1 && (
            <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label={t('Brand pagination', 'ទំព័រម៉ាកយីហោ')}>
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-9 w-9 rounded-xl"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                aria-label={t('Previous page', 'ទំព័រមុន')}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <Button
                  key={page}
                  type="button"
                  size="sm"
                  variant={currentPage === page ? 'default' : 'outline'}
                  className="h-9 min-w-9 rounded-xl px-3"
                  onClick={() => setCurrentPage(page)}
                  aria-current={currentPage === page ? 'page' : undefined}
                >
                  {page}
                </Button>
              ))}

              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-9 w-9 rounded-xl"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                aria-label={t('Next page', 'ទំព័របន្ទាប់')}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
