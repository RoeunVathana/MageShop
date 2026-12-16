import React, { createContext, useCallback, useContext, useState, useEffect } from 'react'
import { storeSettingsService, type StoreCurrencySettings } from '@/services/storeSettings.service'
import { api } from '@/lib/api'
import { productService } from '@/services/product.service'

export interface CartItem {
  id: number
  /** Stable catalog key used to recover carts after a database reseed. */
  sku?: string
  slug: string
  name: string
  price: number
  originalPrice?: number
  quantity: number
  image: string
  vendor?: string
}

export interface FavoriteItem {
  id: number
  slug: string
  name: string
  price: number
  originalPrice?: number
  image: string
  vendor?: string
  category?: string
}

export interface FreeRewardProduct {
  id: number
  name: string
  slug: string
  sku: string
  price: number
  discount_price: number | null
  effective_price: number
  image_url: string
  points_cost: number
}

export interface AppliedCoupon {
  code: string
  description: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  discount_amount: number
}

interface ShopEngagementContextType {
  // Cart
  cartItems: CartItem[]
  cartCount: number
  subtotal: number
  addToCart: (item: Omit<CartItem, 'quantity'>, qty?: number) => void
  removeFromCart: (id: number) => void
  updateCartQty: (id: number, qty: number) => void
  clearCart: () => void
  syncCartWithCatalog: () => Promise<{ removed: number; adjusted: number }>

  // Favorites / Customer Likes
  favorites: FavoriteItem[]
  favoritesCount: number
  toggleFavorite: (item: FavoriteItem) => boolean
  isFavorite: (id: number) => boolean

  // Loyalty Points (Earn +5 pts/buy, 100 pts = Free Item <= $30)
  loyaltyPoints: number
  setLoyaltyPoints: React.Dispatch<React.SetStateAction<number>>
  addLoyaltyPoints: (pts: number) => void
  freeRewardItem: FreeRewardProduct | null
  setFreeRewardItem: (item: FreeRewardProduct | null) => void
  eligibleFreeProducts: FreeRewardProduct[]
  refreshEligibleFreeProducts: () => Promise<void>

  // Discount Coupons
  appliedCoupon: AppliedCoupon | null
  setAppliedCoupon: (coupon: AppliedCoupon | null) => void

  // Recent Tracked Orders
  recentOrders: string[]
  addRecentOrder: (orderNum: string) => void

  // Language (EN / KM) & Currency (USD / KHR)
  language: 'EN' | 'KM'
  setLanguage: (lang: 'EN' | 'KM') => void
  t: (en: string, km: string) => string
  currency: 'USD' | 'KHR'
  setCurrency: (curr: 'USD' | 'KHR') => void
  defaultCurrency: 'USD' | 'KHR'
  usdToKhrRate: number
  setUsdToKhrRate: (rate: number) => void
  allowedCurrencies: 'BOTH' | 'USD_ONLY' | 'KHR_ONLY'
  setAllowedCurrencies: (mode: 'BOTH' | 'USD_ONLY' | 'KHR_ONLY') => void
  currencyAutoSwitchLang: boolean
  setCurrencyAutoSwitchLang: (val: boolean) => void
  formatPrice: (usdAmount: number, targetCurrency?: 'USD' | 'KHR') => string
  usdToKhr: (usdAmount: number) => number
  khrToUsd: (khrAmount: number) => number
  storeSettings: StoreCurrencySettings
  refreshStoreSettings: () => Promise<void>
  refreshCurrencySettings: () => Promise<void>
}

const FALLBACK_FREE_PRODUCTS: FreeRewardProduct[] = [
  {
    id: 7,
    name: 'Anker PowerLine III USB-C Fast Charging Cable (100W)',
    slug: 'anker-powerline-iii-usbc-cable',
    sku: 'RWD-ANK-015',
    price: 18.0,
    discount_price: 14.5,
    effective_price: 14.5,
    image_url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=400&q=80',
    points_cost: 100,
  },
  {
    id: 9,
    name: 'Xiaomi Mi Dual-Mode Silent Wireless Mouse',
    slug: 'xiaomi-mi-wireless-silent-mouse',
    sku: 'RWD-XIA-022',
    price: 22.0,
    discount_price: 19.0,
    effective_price: 19.0,
    image_url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=400&q=80',
    points_cost: 100,
  },
  {
    id: 8,
    name: 'JBL GO 3 Portable Waterproof Bluetooth Speaker',
    slug: 'jbl-go-3-portable-bluetooth-speaker',
    sku: 'RWD-JBL-029',
    price: 29.0,
    discount_price: 24.99,
    effective_price: 24.99,
    image_url: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=400&q=80',
    points_cost: 100,
  },
  {
    id: 10,
    name: 'MegaBasics Insulated Stainless Steel Travel Tumbler (750ml)',
    slug: 'megabasics-stainless-travel-tumbler',
    sku: 'RWD-MGB-019',
    price: 19.5,
    discount_price: 16.0,
    effective_price: 16.0,
    image_url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=400&q=80',
    points_cost: 100,
  },
]

const ShopEngagementContext = createContext<ShopEngagementContextType | undefined>(undefined)

export function ShopEngagementProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_cart_v2')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [favorites, setFavorites] = useState<FavoriteItem[]>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_favorites_v2')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [loyaltyPoints, setLoyaltyPoints] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_loyalty_points_v2')
      return saved !== null ? Number(saved) : 0
    } catch {
      return 0
    }
  })

  const [freeRewardItem, setFreeRewardItem] = useState<FreeRewardProduct | null>(null)
  const [eligibleFreeProducts, setEligibleFreeProducts] = useState<FreeRewardProduct[]>(FALLBACK_FREE_PRODUCTS)
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null)
  const [recentOrders, setRecentOrders] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_recent_orders_v2')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [language, setLanguageState] = useState<'EN' | 'KM'>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_language')
      return saved === 'KM' ? 'KM' : 'EN'
    } catch {
      return 'EN'
    }
  })

  // Store Settings & Exchange Rates
  const [defaultCurrency, setDefaultCurrency] = useState<'USD' | 'KHR'>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_default_currency')
      return saved === 'KHR' ? 'KHR' : 'USD'
    } catch {
      return 'USD'
    }
  })

  const [usdToKhrRate, setUsdToKhrRateState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_usd_to_khr_rate')
      return saved ? Number(saved) : 4100
    } catch {
      return 4100
    }
  })

  const [allowedCurrencies, setAllowedCurrenciesState] = useState<'BOTH' | 'USD_ONLY' | 'KHR_ONLY'>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_allowed_currencies')
      return (saved as any) || 'BOTH'
    } catch {
      return 'BOTH'
    }
  })

  const [currencyAutoSwitchLang, setCurrencyAutoSwitchLangState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('megacommerce_currency_auto_switch') === 'true'
    } catch {
      return false
    }
  })

  const [currency, setCurrencyState] = useState<'USD' | 'KHR'>(() => {
    try {
      const saved = localStorage.getItem('megacommerce_currency')
      if (saved === 'KHR' || saved === 'USD') return saved
      const savedDefault = localStorage.getItem('megacommerce_default_currency')
      return savedDefault === 'KHR' ? 'KHR' : 'USD'
    } catch {
      return 'USD'
    }
  })

  const [storeSettings, setStoreSettings] = useState<StoreCurrencySettings>(() =>
    storeSettingsService.mapSettingData({})
  )

  const setUsdToKhrRate = (rate: number) => {
    const validRate = Math.max(1, Math.round(Number(rate) || 4100))
    setUsdToKhrRateState(validRate)
    try {
      localStorage.setItem('megacommerce_usd_to_khr_rate', String(validRate))
    } catch {}
  }

  const setAllowedCurrencies = (mode: 'BOTH' | 'USD_ONLY' | 'KHR_ONLY') => {
    setAllowedCurrenciesState(mode)
    try {
      localStorage.setItem('megacommerce_allowed_currencies', mode)
    } catch {}
    if (mode === 'USD_ONLY' && currency !== 'USD') {
      setCurrencyState('USD')
      localStorage.setItem('megacommerce_currency', 'USD')
    } else if (mode === 'KHR_ONLY' && currency !== 'KHR') {
      setCurrencyState('KHR')
      localStorage.setItem('megacommerce_currency', 'KHR')
    }
  }

  const setCurrencyAutoSwitchLang = (val: boolean) => {
    setCurrencyAutoSwitchLangState(val)
    try {
      localStorage.setItem('megacommerce_currency_auto_switch', val ? 'true' : 'false')
    } catch {}
  }

  const refreshCurrencySettings = async () => {
    try {
      const settings = await storeSettingsService.getPublicSettings()
      setStoreSettings(settings)
      if (settings.usd_to_khr_rate && settings.usd_to_khr_rate > 0) {
        setUsdToKhrRateState(settings.usd_to_khr_rate)
        localStorage.setItem('megacommerce_usd_to_khr_rate', String(settings.usd_to_khr_rate))
      }
      if (settings.default_currency) {
        setDefaultCurrency(settings.default_currency)
        localStorage.setItem('megacommerce_default_currency', settings.default_currency)
        const userHasManualChoice = localStorage.getItem('megacommerce_currency')
        if (!userHasManualChoice) {
          setCurrencyState(settings.default_currency)
        }
      }
      if (settings.allowed_currencies) {
        const mode = settings.allowed_currencies as any
        setAllowedCurrenciesState(mode)
        localStorage.setItem('megacommerce_allowed_currencies', mode)
        if (mode === 'USD_ONLY') setCurrencyState('USD')
        if (mode === 'KHR_ONLY') setCurrencyState('KHR')
      }
      if (typeof settings.currency_auto_switch_lang === 'boolean') {
        setCurrencyAutoSwitchLangState(settings.currency_auto_switch_lang)
        localStorage.setItem(
          'megacommerce_currency_auto_switch',
          settings.currency_auto_switch_lang ? 'true' : 'false'
        )
      }
    } catch {
      // Keep offline/default storage values
    }
  }

  useEffect(() => {
    refreshCurrencySettings()
  }, [])

  const usdToKhr = (usdAmount: number): number => {
    return Math.round((Number(usdAmount || 0) * usdToKhrRate) / 100) * 100
  }

  const khrToUsd = (khrAmount: number): number => {
    return Number((Number(khrAmount || 0) / (usdToKhrRate || 4100)).toFixed(2))
  }

  const setLanguage = (lang: 'EN' | 'KM') => {
    setLanguageState(lang)
    try {
      localStorage.setItem('megacommerce_language', lang)
      const isKm = lang === 'KM'
      document.documentElement.lang = isKm ? 'km' : 'en'
      if (isKm) {
        document.documentElement.classList.add('khmer-mode')
        document.body.classList.add('khmer-mode')
      } else {
        document.documentElement.classList.remove('khmer-mode')
        document.body.classList.remove('khmer-mode')
      }

      // Auto-switch currency with language if enabled by admin
      if (currencyAutoSwitchLang && allowedCurrencies === 'BOTH') {
        if (lang === 'KM') {
          setCurrencyState('KHR')
          localStorage.setItem('megacommerce_currency', 'KHR')
        } else {
          setCurrencyState('USD')
          localStorage.setItem('megacommerce_currency', 'USD')
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const setCurrency = (curr: 'USD' | 'KHR') => {
    if (allowedCurrencies === 'USD_ONLY' && curr !== 'USD') return
    if (allowedCurrencies === 'KHR_ONLY' && curr !== 'KHR') return

    setCurrencyState(curr)
    try {
      localStorage.setItem('megacommerce_currency', curr)
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    const isKm = language === 'KM'
    document.documentElement.lang = isKm ? 'km' : 'en'
    if (isKm) {
      document.documentElement.classList.add('khmer-mode')
      document.body.classList.add('khmer-mode')
    } else {
      document.documentElement.classList.remove('khmer-mode')
      document.body.classList.remove('khmer-mode')
    }
  }, [language])

  const t = useCallback((en: string, km: string): string => (language === 'KM' ? km : en), [language])

  const formatPrice = (usdAmount: number, targetCurrency?: 'USD' | 'KHR'): string => {
    const safeUsd = Number(usdAmount || 0)
    const effectiveCurr = targetCurrency || currency
    if (effectiveCurr === 'KHR') {
      const khrAmount = Math.round((safeUsd * usdToKhrRate) / 100) * 100
      return `${khrAmount.toLocaleString()} ៛`
    }
    return `$${safeUsd.toFixed(2)}`
  }

  useEffect(() => {
    localStorage.setItem('megacommerce_cart_v2', JSON.stringify(cartItems))
  }, [cartItems])

  useEffect(() => {
    localStorage.setItem('megacommerce_favorites_v2', JSON.stringify(favorites))
  }, [favorites])

  useEffect(() => {
    localStorage.setItem('megacommerce_loyalty_points_v2', String(loyaltyPoints))
  }, [loyaltyPoints])

  useEffect(() => {
    localStorage.setItem('megacommerce_recent_orders_v2', JSON.stringify(recentOrders))
  }, [recentOrders])

  // Fetch live eligible free reward products (<= $30) from backend
  const refreshEligibleFreeProducts = async () => {
    try {
      const res = await api.get<any>('/loyalty/summary')
      if (res?.data?.eligible_free_products?.length > 0) {
        setEligibleFreeProducts(res.data.eligible_free_products)
      }
    } catch {
      // Keep fallback eligible products
    }
  }

  useEffect(() => {
    refreshEligibleFreeProducts()
  }, [loyaltyPoints])

  const addToCart = (item: Omit<CartItem, 'quantity'>, qty = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === item.id || i.slug === item.slug)
      if (existing) {
        return prev.map((i) =>
          i.id === item.id || i.slug === item.slug ? { ...i, quantity: i.quantity + qty } : i
        )
      }
      return [...prev, { ...item, quantity: qty }]
    })
  }

  const removeFromCart = (id: number) => {
    setCartItems((prev) => prev.filter((i) => i.id !== id))
  }

  const updateCartQty = (id: number, qty: number) => {
    if (qty <= 0) {
      removeFromCart(id)
      return
    }
    setCartItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)))
  }

  const clearCart = () => {
    setCartItems([])
    setAppliedCoupon(null)
    setFreeRewardItem(null)

    // Persist the successful checkout immediately. The state effect below
    // will also write this value, but the synchronous write prevents a quick
    // redirect or refresh from restoring the previous cart snapshot.
    try {
      localStorage.setItem('megacommerce_cart_v2', '[]')
    } catch {
      // Ignore storage failures; React state is still cleared for this session.
    }
  }

  const syncCartWithCatalog = async (): Promise<{ removed: number; adjusted: number }> => {
    if (!cartItems.length) return { removed: 0, adjusted: 0 }

    const products = await productService.getProductAvailability(
      cartItems.map((item) => item.id),
      cartItems.map((item) => item.slug).filter(Boolean),
    )
    const byId = new Map(products.map((product) => [product.id, product]))
    const bySlug = new Map(products.map((product) => [product.slug, product]))
    let removed = 0
    let adjusted = 0

    const nextItems = cartItems.flatMap((item) => {
      // IDs can change after a database reseed or data restore. Slug is the
      // stable public catalog key, so use it to recover a stale browser cart.
      const product = byId.get(item.id) || bySlug.get(item.slug)
      const isUnavailable = !product || !product.is_active || product.status !== 'active'
      const isDigital = product?.product_type === 'digital'
      const availableStock = Number(product?.available_stock ?? 0)

      if (isUnavailable || (!isDigital && availableStock <= 0)) {
        removed += 1
        return []
      }

      const quantity = isDigital ? item.quantity : Math.min(item.quantity, availableStock)
      if (quantity !== item.quantity) adjusted += 1
      const effectivePrice = product.discount_price !== null && product.discount_price > 0 && product.discount_price < product.selling_price
        ? product.discount_price
        : product.selling_price

      return [{
        ...item,
        id: product.id,
        sku: product.sku || item.sku,
        slug: product.slug,
        name: product.name,
        price: effectivePrice,
        originalPrice: product.price,
        image: product.image_url || item.image,
        quantity,
      }]
    })

    const changed = nextItems.length !== cartItems.length || nextItems.some((item, index) => {
      const previous = cartItems[index]
      return !previous
        || item.id !== previous.id
        || item.slug !== previous.slug
        || item.name !== previous.name
        || item.price !== previous.price
        || item.originalPrice !== previous.originalPrice
        || item.quantity !== previous.quantity
        || item.image !== previous.image
    })
    if (removed > 0 || adjusted > 0 || changed) {
      setCartItems(nextItems)
    }
    return { removed, adjusted }
  }

  const toggleFavorite = (item: FavoriteItem): boolean => {
    const exists = favorites.some((f) => f.id === item.id || f.slug === item.slug)
    if (exists) {
      setFavorites((prev) => prev.filter((f) => f.id !== item.id && f.slug !== item.slug))
    } else {
      setFavorites((prev) => [item, ...prev])
    }
    api.post('/wishlist/toggle', { product_id: item.id }).catch(() => {})
    return !exists
  }

  const isFavorite = (id: number) => favorites.some((f) => f.id === id)

  const addLoyaltyPoints = (pts: number) => {
    setLoyaltyPoints((prev) => Math.max(0, prev + pts))
  }

  const addRecentOrder = (orderNum: string) => {
    setRecentOrders((prev) => [orderNum, ...prev.filter((o) => o !== orderNum)].slice(0, 8))
  }

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0)
  const subtotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0)

  return (
    <ShopEngagementContext.Provider
      value={{
        cartItems,
        cartCount,
        subtotal,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        syncCartWithCatalog,
        favorites,
        favoritesCount: favorites.length,
        toggleFavorite,
        isFavorite,
        loyaltyPoints,
        setLoyaltyPoints,
        addLoyaltyPoints,
        freeRewardItem,
        setFreeRewardItem,
        eligibleFreeProducts,
        refreshEligibleFreeProducts,
        appliedCoupon,
        setAppliedCoupon,
        recentOrders,
        addRecentOrder,
        language,
        setLanguage,
        t,
        currency,
        setCurrency,
        defaultCurrency,
        usdToKhrRate,
        setUsdToKhrRate,
        allowedCurrencies,
        setAllowedCurrencies,
        currencyAutoSwitchLang,
        setCurrencyAutoSwitchLang,
        formatPrice,
        usdToKhr,
        khrToUsd,
        storeSettings,
        refreshStoreSettings: refreshCurrencySettings,
        refreshCurrencySettings,
      }}
    >
      {children}
    </ShopEngagementContext.Provider>
  )
}

export function useShopEngagement() {
  const ctx = useContext(ShopEngagementContext)
  if (!ctx) {
    throw new Error('useShopEngagement must be used within a ShopEngagementProvider')
  }
  return ctx
}

