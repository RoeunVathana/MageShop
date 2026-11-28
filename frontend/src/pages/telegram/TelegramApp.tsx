import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Search,
  Flame,
  Zap,
  Award,
  RefreshCw,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  telegramApi,
  StoreSettings,
  ProductItem,
  CategoryItem,
} from '@/services/telegramApi';
import { TelegramHeader } from '@/components/telegram/TelegramHeader';
import { TelegramHeroBanner } from '@/components/telegram/TelegramHeroBanner';
import { TelegramCategoryBar } from '@/components/telegram/TelegramCategoryBar';
import { TelegramProductCard } from '@/components/telegram/TelegramProductCard';
import { TelegramProductDetail } from '@/components/telegram/TelegramProductDetail';
import { TelegramBottomNav, TelegramViewTab } from '@/components/telegram/TelegramBottomNav';
import { TelegramAiChatModal } from '@/components/telegram/TelegramAiChatModal';
import { TelegramCartDrawer } from '@/components/telegram/TelegramCartDrawer';
import { TelegramOrdersView } from '@/components/telegram/TelegramOrdersView';
import { TelegramAdminView } from '@/components/telegram/TelegramAdminView';
import { TelegramSellerView } from '@/components/telegram/TelegramSellerView';
import { TelegramProfileView } from '@/components/telegram/TelegramProfileView';
import { useShopEngagement } from '@/context/ShopEngagementContext';
import { localizeCategoryName, localizeStoreName } from '@/components/telegram/telegramCatalogI18n';

export const TelegramApp: React.FC = () => {
  const { language, t } = useShopEngagement();
  const telegramClientUser = typeof window !== 'undefined' ? window.Telegram?.WebApp?.initDataUnsafe?.user : undefined;
  const [currentTab, setCurrentTab] = useState<TelegramViewTab>('home');
  const [storeSettings, setStoreSettings] = useState<StoreSettings | undefined>(undefined);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Tabs
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sectionTab, setSectionTab] = useState<string>('all'); // all, featured, new, best_sellers, flash_sales
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogMeta, setCatalogMeta] = useState({ current_page: 1, last_page: 1, per_page: 8, total: 0 });

  // Modals & Panels
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [productDetailLoading, setProductDetailLoading] = useState(false);
  const [adminModeActive, setAdminModeActive] = useState(false);
  const [sellerModeActive, setSellerModeActive] = useState(false);

  // Initialize Telegram WebApp & Auth
  useEffect(() => {
    const tgApp = window.Telegram?.WebApp;
    if (tgApp) {
      tgApp.ready();
      tgApp.expand();
    }

    const initAuth = async () => {
      try {
        const initData = tgApp?.initData || '';
        // If no raw initData (running in dev browser), authenticate in demo mode
        const isDev = !initData;
        await telegramApi.authenticate(initData, isDev, 'customer');

        // Fetch Store settings & profile
        const [settings, profileRes, catRes] = await Promise.all([
          telegramApi.getStoreSettings(),
          telegramApi.getProfile(),
          telegramApi.getCategories(),
        ]);

        setStoreSettings(settings);
        setUserProfile(profileRes);
        setCategories(catRes);

        // Check role capabilities returned by the server.
        const roles = Array.isArray(profileRes?.user?.roles) ? profileRes.user.roles.map((role: unknown) => String(role).toUpperCase()) : [];
        const isAdmin = profileRes?.telegram?.is_bot_admin || roles.some((role: string) => ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(role));
        const isSeller = roles.some((role: string) => ['SELLER', 'SELLER_STAFF'].includes(role));

        if (isAdmin) {
          // Keep note of admin eligibility
        }
        if (!isSeller) setSellerModeActive(false);
      } catch (err) {
        console.error('Initialization error', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Reset pagination whenever the active catalog filter changes.
  useEffect(() => {
    setCatalogPage(1);
  }, [selectedCategory, sectionTab, searchQuery]);

  // Fetch one page of products on filter or page changes.
  useEffect(() => {
    let cancelled = false;
    const fetchCatalog = async () => {
      setLoading(true);
      try {
        const res = await telegramApi.getProducts({
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          tab: sectionTab,
          search: searchQuery || undefined,
          page: catalogPage,
          limit: 8,
        });
        if (cancelled) return;
        setProducts(res.data || []);
        setCatalogMeta(res.meta || { current_page: catalogPage, last_page: 1, per_page: 8, total: res.data?.length || 0 });
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load products', err);
        setProducts([]);
        setCatalogMeta({ current_page: 1, last_page: 1, per_page: 8, total: 0 });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchCatalog();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory, sectionTab, searchQuery, catalogPage]);

  const handleSwitchDemoRole = async (role: string) => {
    try {
      setLoading(true);
      await telegramApi.authenticate('', true, role);
      const profileRes = await telegramApi.getProfile();
      setUserProfile(profileRes);
      if (role === 'admin') {
        setAdminModeActive(true);
        setSellerModeActive(false);
      } else if (role === 'seller') {
        setAdminModeActive(false);
        setSellerModeActive(true);
      } else {
        setAdminModeActive(false);
        setSellerModeActive(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleProductSelect = async (product: ProductItem) => {
    setSelectedProduct(product);
    setProductDetailLoading(true);

    try {
      const detail = await telegramApi.getProduct(product.id);
      if (detail) {
        setSelectedProduct((currentProduct) => currentProduct?.id === product.id
          ? { ...currentProduct, ...detail }
          : currentProduct);
      }
    } catch (error) {
      // Keep the catalog product visible when the optional detail request is unavailable.
      console.warn('Could not load extended product details', error);
    } finally {
      setProductDetailLoading(false);
    }
  };

  const isUserStaff =
    userProfile?.telegram?.is_bot_admin ||
    userProfile?.user?.roles?.includes('ADMIN') ||
    userProfile?.user?.roles?.includes('SUPER_ADMIN') ||
    userProfile?.user?.roles?.includes('STAFF');

  const isUserSeller = Array.isArray(userProfile?.user?.roles) && userProfile.user.roles.some((role: unknown) => ['SELLER', 'SELLER_STAFF'].includes(String(role).toUpperCase()));

  // Telegram exposes the signed-in Mini App user through initDataUnsafe. Prefer
  // it for the visible profile, while retaining the API profile for roles and
  // customer data loaded from the server.
  const effectiveUserProfile = telegramClientUser
    ? {
        ...userProfile,
        telegram: {
          ...userProfile?.telegram,
          telegram_user_id: telegramClientUser.id,
          telegram_username: telegramClientUser.username,
          first_name: telegramClientUser.first_name,
          last_name: telegramClientUser.last_name,
          language_code: telegramClientUser.language_code,
          photo_url: telegramClientUser.photo_url || userProfile?.telegram?.photo_url,
        },
      }
    : userProfile;
  const telegramDisplayName = [telegramClientUser?.first_name, telegramClientUser?.last_name].filter(Boolean).join(' ')
    || effectiveUserProfile?.telegram?.first_name
    || effectiveUserProfile?.user?.name
    || 'Shopper';

  const sectionTabs = [
    { id: 'all', label: t('All Items', 'ទំនិញទាំងអស់') },
    { id: 'featured', label: t('Featured', 'ពេញនិយម'), icon: Flame },
    { id: 'flash_sales', label: t('Flash Sale', 'ការបញ្ចុះតម្លៃរហ័ស'), icon: Zap },
    { id: 'best_sellers', label: t('Top Rated', 'ពេញនិយមបំផុត'), icon: Award },
    { id: 'new', label: t('New Arrivals', 'ទំនិញថ្មី') },
  ];

  const paginationStart = Math.min(
    Math.max(1, catalogPage - 2),
    Math.max(1, catalogMeta.last_page - 4),
  );
  const paginationPages = Array.from(
    { length: Math.min(5, catalogMeta.last_page) },
    (_, index) => paginationStart + index,
  );

  return (
    <div className="min-h-screen bg-muted/20 text-foreground flex justify-center selection:bg-indigo-500 selection:text-white">
      {/* Mobile Frame Container: Centered, max-w-md */}
      <div className="w-full max-w-md min-h-screen bg-background border-x border-border flex flex-col relative shadow-xl">
        {/* Header */}
        <TelegramHeader
          storeSettings={storeSettings}
          userName={telegramDisplayName}
          userPhoto={effectiveUserProfile?.telegram?.photo_url}
          isAdmin={isUserStaff}
          adminModeActive={adminModeActive}
          onToggleAdminMode={() => setAdminModeActive(!adminModeActive)}
          isSeller={isUserSeller}
          sellerModeActive={sellerModeActive}
          onToggleSellerMode={() => setSellerModeActive(!sellerModeActive)}
          onOpenProfile={() => setCurrentTab('profile')}
        />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto">
          {adminModeActive ? (
            <TelegramAdminView />
          ) : sellerModeActive && isUserSeller ? (
            <TelegramSellerView />
          ) : currentTab === 'home' ? (
            <div className="space-y-3 pb-24">
              {/* Hero Banner with Personalized Greeting */}
              <TelegramHeroBanner
                customerName={telegramDisplayName}
                storeSettings={storeSettings}
                onExploreDeals={() => setSectionTab('flash_sales')}
              />

              {/* Category Pills Bar */}
              <TelegramCategoryBar
                categories={categories}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
              />

              {/* Search Bar */}
              <div className="px-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('Search genuine electronics, SKU, brand...', 'ស្វែងរកអេឡិចត្រូនិក SKU ឬម៉ាក...')}
                    className="w-full bg-muted/60 border border-border/80 rounded-2xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-foreground placeholder:text-muted-foreground"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs font-bold"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {/* Section Tabs (Featured, Flash Sales, Best Sellers, New) */}
              <div className="px-4 overflow-x-auto no-scrollbar">
                <div className="flex items-center space-x-1.5 border-b border-border/60 pb-1 min-w-max">
                  {sectionTabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = sectionTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setSectionTab(tab.id)}
                        className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {Icon && <Icon className="w-3.5 h-3.5" />}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Product Grid */}
              <div className="px-4">
                {loading ? (
                  <div className="py-16 text-center space-y-2">
                    <RefreshCw className="w-7 h-7 text-indigo-500 animate-spin mx-auto" />
                    <p className="text-xs text-muted-foreground">{t('Retrieving store inventory...', 'កំពុងទាញយកស្តុកទំនិញ...')}</p>
                  </div>
                ) : products.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <ShoppingBag className="w-10 h-10 text-muted-foreground/30 mx-auto" />
                    <p className="text-sm font-semibold text-foreground">{t('No products found', 'រកមិនឃើញទំនិញទេ')}</p>
                    <p className="text-xs text-muted-foreground">{t('Try clearing filters or search query.', 'សូមសម្អាតតម្រង ឬសាកល្បងពាក្យស្វែងរកផ្សេង។')}</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      {products.map((product) => (
                        <TelegramProductCard key={product.id} product={product} onSelect={handleProductSelect} />
                      ))}
                    </div>
                    {catalogMeta.last_page > 1 && (
                      <nav className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-border bg-card p-2" aria-label={t('Product pagination', 'ការបែងចែកទំព័រទំនិញ')}>
                      <button
                        type="button"
                        onClick={() => setCatalogPage((page) => Math.max(1, page - 1))}
                        disabled={catalogPage <= 1 || loading}
                        className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        {t('Prev', 'មុន')}
                      </button>

                      <div className="flex items-center gap-1">
                        {paginationPages.map((page) => (
                          <button
                            key={page}
                            type="button"
                            onClick={() => setCatalogPage(page)}
                            disabled={loading}
                            aria-current={catalogPage === page ? 'page' : undefined}
                            className={`h-8 min-w-8 rounded-lg px-2 text-[11px] font-bold transition-colors ${
                              catalogPage === page
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'text-muted-foreground hover:bg-muted'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setCatalogPage((page) => Math.min(catalogMeta.last_page, page + 1))}
                        disabled={catalogPage >= catalogMeta.last_page || loading}
                        className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
                      >
                        {t('Next', 'បន្ទាប់')}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                      </nav>
                    )}
                  </>
                )}
              </div>
            </div>
          ) : currentTab === 'categories' ? (
            <div className="p-4 space-y-3 pb-24">
              <h2 className="text-sm font-bold text-foreground">{t('All Departments', 'ផ្នែកទំនិញទាំងអស់')}</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCategory(c.slug);
                      setCurrentTab('home');
                    }}
                    className="bg-card p-3.5 rounded-2xl border border-border text-left hover:border-indigo-500 shadow-2xs transition-all space-y-1"
                  >
                    <div className="font-bold text-xs text-foreground">{localizeCategoryName(c, language)}</div>
                    <div className="text-[10px] text-muted-foreground">{c.products_count} {t('products', 'មុខទំនិញ')}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : currentTab === 'cart' ? (
            <div className="pb-24">
              <TelegramCartDrawer
                isOpen={true}
                onClose={() => setCurrentTab('home')}
                storeSettings={storeSettings}
                userProfile={effectiveUserProfile}
              />
            </div>
          ) : currentTab === 'orders' ? (
            <TelegramOrdersView
              orders={effectiveUserProfile?.recent_orders || []}
              onStartShopping={() => setCurrentTab('home')}
            />
          ) : (
            <TelegramProfileView
              userProfile={effectiveUserProfile}
              storeSettings={storeSettings}
              isSeller={isUserSeller}
              sellerModeActive={sellerModeActive}
              onToggleSellerMode={() => setSellerModeActive(!sellerModeActive)}
              onSwitchRole={handleSwitchDemoRole}
              onOpenSupport={() => setIsAiChatOpen(true)}
            />
          )}
        </main>

        {/* Slide-Up AI Chat Modal */}
        <TelegramAiChatModal
          isOpen={isAiChatOpen}
          onClose={() => setIsAiChatOpen(false)}
          storeName={localizeStoreName(storeSettings?.store_name, language)}
        />

        {/* Cart Drawer for Quick Checkout */}
        <TelegramCartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          storeSettings={storeSettings}
          userProfile={effectiveUserProfile}
        />

        {selectedProduct && (
          <TelegramProductDetail
            key={selectedProduct.id}
            product={selectedProduct}
            isLoading={productDetailLoading}
            onClose={() => {
              setSelectedProduct(null);
              setProductDetailLoading(false);
            }}
          />
        )}

        {/* Bottom Navigation */}
        <TelegramBottomNav currentTab={currentTab} onTabChange={setCurrentTab} />

        {/* AI shortcut stays in the bottom area, above the footer navigation */}
        {!adminModeActive && (
          <button
            onClick={() => {
              if (window.Telegram?.WebApp?.HapticFeedback) {
                window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
              }
              setIsAiChatOpen(true);
            }}
            className="fixed bottom-[4.75rem] right-4 sm:right-[calc(50%-200px)] z-40 bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white p-3.5 rounded-full shadow-lg shadow-indigo-500/30 flex items-center justify-center active:scale-95 transition-all group ring-2 ring-white/20"
            title={t('Open AI Shopping Assistant', 'បើកជំនួយការទិញទំនិញ AI')}
            aria-label={t('Open AI Shopping Assistant', 'បើកជំនួយការទិញទំនិញ AI')}
          >
            <Sparkles className="w-5 h-5 animate-pulse text-amber-300" />
            <span className="max-w-0 overflow-hidden whitespace-nowrap transition-all duration-300 text-xs font-bold px-0 group-hover:max-w-xs group-hover:px-1.5">
              {t('AI Assistant', 'ជំនួយការ AI')}
            </span>
          </button>
        )}
      </div>
    </div>
  );
};

