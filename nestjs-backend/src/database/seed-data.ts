export interface SeedRole {
  name: string;
  slug: string;
  description: string;
}

export interface SeedPermission {
  name: string;
  slug: string;
  group: string;
  description: string;
}

export interface SeedCategory {
  name: string;
  slug: string;
  icon: string;
  description: string;
  sortOrder: number;
  parentSlug?: string;
}

export interface SeedAttribute {
  categorySlug: string;
  name: string;
  code: string;
  type: string;
  required?: boolean;
  filterable?: boolean;
  variantOption?: boolean;
  sortOrder: number;
  options?: string[];
}

export interface SeedBrand {
  name: string;
  slug: string;
  logoUrl: string;
  description: string;
  country: string;
  website: string;
  sortOrder: number;
  seoTitle: string;
  seoDescription: string;
  translations: Array<{ locale: string; name: string; description: string }>;
}

export interface SeedProduct {
  name: string;
  slug: string;
  sku: string;
  legacyCategorySlug: string;
  universalCategorySlug?: string;
  brand: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  galleryUrls: string[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isFlashSale: boolean;
  isNewArrival: boolean;
  productType?: 'simple' | 'variable' | 'digital' | 'bundle';
  variants?: SeedVariant[];
  specifications: Record<string, string>;
}

export interface SeedVariant {
  sku: string;
  name: string;
  sellingPrice: number;
  stockQuantity: number;
  lowStockThreshold?: number;
  imageUrl?: string;
  attributeValues?: Array<{ code: string; value: string }>;
}

export interface SeedBanner {
  title: string;
  subtitle: string;
  badgeText: string;
  imageUrl: string;
  videoUrl?: string | null;
  linkUrl: string;
  buttonText: string;
  backgroundStyle: string;
  placement: string;
  sortOrder: number;
}

export const SEED_ROLES: SeedRole[] = [
  ['SUPER_ADMIN', 'super_admin', 'System Super Administrator with unrestricted root access.'],
  ['ADMIN', 'admin', 'Platform Administrator managing platform operations, disputes, and compliance.'],
  ['STAFF', 'staff', 'General operational staff handling day-to-day administrative tasks.'],
  ['PRODUCT_MANAGER', 'product_manager', 'Oversees product catalogs, categories, brands, variants, and pricing.'],
  ['ORDER_MANAGER', 'order_manager', 'Manages order lifecycle, fulfillment queues, customer cancellations, and statuses.'],
  ['INVENTORY_MANAGER', 'inventory_manager', 'Controls stock movements, counts, valuation, and threshold alerts.'],
  ['WAREHOUSE_MANAGER', 'warehouse_manager', 'Supervises physical warehouses, bin locations, and goods receiving.'],
  ['FINANCE_MANAGER', 'finance_manager', 'Authorizes expenses, budgets, payouts, and financial policy execution.'],
  ['ACCOUNTANT', 'accountant', 'Posts double-entry journals, reconciles banks, and prepares reports.'],
  ['PURCHASING_MANAGER', 'purchasing_manager', 'Creates purchase orders, handles supplier quotations, and 3-way matching.'],
  ['CUSTOMER_SUPPORT', 'customer_support', 'Assists customers, handles inquiries, and reviews dispute tickets.'],
  ['LOGISTICS_MANAGER', 'logistics_manager', 'Oversees delivery dispatch, carrier fleets, routes, and performance.'],
  ['DISPATCHER', 'dispatcher', 'Assigns parcels to delivery drivers and monitors live transit.'],
  ['DELIVERY_DRIVER', 'delivery_driver', 'Fulfills delivery packages, broadcasts GPS location, collects proof.'],
  ['COURIER', 'courier', 'Courier role for assigned delivery routes and cash handover confirmation.'],
  ['DELIVERY', 'delivery', 'Delivery Location Manager with fleet-wide access to customer destinations and driver GPS positions.'],
  ['SELLER', 'seller', 'Multi-vendor merchant store owner managing storefront and products.'],
  ['SELLER_STAFF', 'seller_staff', 'Staff member assisting an authorized marketplace vendor.'],
  ['CUSTOMER', 'customer', 'Verified retail customer purchasing goods and managing personal profile.'],
].map(([name, slug, description]) => ({ name, slug, description }));

export const SEED_PERMISSIONS: SeedPermission[] = [
  ['View Products', 'products.view', 'products', 'View catalog products and specifications'],
  ['Create Products', 'products.create', 'products', 'Create new products and variants'],
  ['Update Products', 'products.update', 'products', 'Update product details, pricing, and images'],
  ['Delete Products', 'products.delete', 'products', 'Archive or delete products'],
  ['View Orders', 'orders.view', 'orders', 'View customer and vendor orders'],
  ['Update Orders', 'orders.update', 'orders', 'Update order statuses and fulfillment'],
  ['View Payments', 'payments.view', 'payments', 'Inspect transactions and settlement references'],
  ['Approve Refunds', 'payments.refund.approve', 'payments', 'Authorize customer refund payouts'],
  ['View Inventory', 'inventory.view', 'inventory', 'Inspect warehouse stock levels and valuation'],
  ['Adjust Inventory', 'inventory.adjust', 'inventory', 'Perform manual and audit stock adjustments'],
  ['Transfer Inventory', 'inventory.transfer', 'inventory', 'Execute warehouse-to-warehouse transfers'],
  ['Approve Inventory', 'inventory.approve', 'inventory', 'Approve write-offs and large count adjustments'],
  ['Manage Suppliers', 'suppliers.manage', 'purchasing', 'Register and maintain vendor suppliers'],
  ['Create Purchases', 'purchases.create', 'purchasing', 'Draft purchase requests and purchase orders'],
  ['Approve Purchases', 'purchases.approve', 'purchasing', 'Authorize purchase order issuance'],
  ['Create Expenses', 'expenses.create', 'expenses', 'Record operational expense claims and bills'],
  ['Approve Expenses', 'expenses.approve', 'expenses', 'Approve corporate and departmental expenses'],
  ['View Accounting', 'accounting.view', 'accounting', 'Inspect chart of accounts and general ledger'],
  ['Create Journals', 'accounting.journals.create', 'accounting', 'Draft double-entry journal entries'],
  ['Post Journals', 'accounting.journals.post', 'accounting', 'Permanently post balanced journals to general ledger'],
  ['View Financial Reports', 'accounting.reports.view', 'accounting', 'Generate and review P&L, balance sheets, and trial balance'],
  ['Reconcile Banking', 'banking.reconcile', 'accounting', 'Perform bank statements and Bakong KHQR reconciliations'],
  ['Assign Deliveries', 'delivery.assign', 'logistics', 'Assign orders to delivery drivers'],
  ['Update Deliveries', 'delivery.update', 'logistics', 'Update shipment transit state and proof of delivery'],
  ['Manage Delivery Locations', 'delivery.location.manage', 'logistics', 'Edit customer delivery addresses, destination coordinates, ETA, and live location data'],
  ['View Live Tracking', 'delivery.tracking.view', 'logistics', 'Monitor real-time GPS fleet positions'],
  ['Manage Seller Delivery', 'seller.delivery.manage', 'seller', 'Manage delivery status, locations, dispatch, and tracking for the seller store'],
  ['Manage Seller Staff', 'seller.staff.manage', 'seller', 'Invite, suspend, and configure staff for the seller store'],
  ['Manage Staff', 'staff.manage', 'administration', 'Invite, suspend, and configure staff accounts'],
  ['Manage Roles', 'roles.manage', 'administration', 'Create and customize role configurations'],
  ['Grant Permissions', 'permissions.grant', 'administration', 'Assign permissions to roles without escalation'],
  ['Manage Settings', 'settings.manage', 'administration', 'Update system and store configurations'],
].map(([name, slug, group, description]) => ({ name, slug, group, description }));

export const ROLE_PERMISSION_SLUGS: Record<string, string[]> = {
  accountant: ['accounting.view', 'accounting.journals.create', 'accounting.journals.post', 'accounting.reports.view', 'banking.reconcile', 'expenses.create'],
  inventory_manager: ['inventory.view', 'inventory.adjust', 'inventory.transfer', 'inventory.approve', 'products.view', 'products.update'],
  customer: ['products.view', 'orders.view', 'delivery.tracking.view'],
  order_manager: ['orders.view', 'orders.update', 'delivery.location.manage', 'delivery.tracking.view'],
  logistics_manager: ['orders.view', 'orders.update', 'delivery.assign', 'delivery.update', 'delivery.location.manage', 'delivery.tracking.view'],
  dispatcher: ['orders.view', 'orders.update', 'delivery.assign', 'delivery.update', 'delivery.location.manage', 'delivery.tracking.view'],
  delivery_driver: ['orders.view', 'orders.update', 'delivery.update', 'delivery.location.manage', 'delivery.tracking.view'],
  courier: ['orders.view', 'orders.update', 'delivery.update', 'delivery.location.manage', 'delivery.tracking.view'],
  delivery: ['orders.view', 'orders.update', 'delivery.update', 'delivery.location.manage', 'delivery.tracking.view'],
  seller: ['products.view', 'products.create', 'products.update', 'products.delete', 'orders.view', 'orders.update', 'delivery.assign', 'delivery.update', 'delivery.location.manage', 'delivery.tracking.view', 'seller.delivery.manage', 'seller.staff.manage'],
  seller_staff: ['products.view', 'products.create', 'products.update', 'products.delete', 'orders.view', 'orders.update', 'delivery.assign', 'delivery.update', 'delivery.location.manage', 'delivery.tracking.view', 'seller.delivery.manage'],
};

export const BASE_CATEGORIES: SeedCategory[] = [
  ['Laptops & Computers', 'laptops', 'Laptop', 'High performance laptops, ultrabooks, and workstations', 1],
  ['Smartphones & Tablets', 'smartphones', 'Smartphone', 'Flagship iOS and Android mobile devices', 2],
  ['Audio & Acoustics', 'audio', 'Headphones', 'Wireless noise cancelling headphones and studio acoustics', 3],
  ['Wearables & Smartwatches', 'wearables', 'Watch', 'GPS fitness smartwatches and smart bands', 4],
  ['Drones & Cameras', 'drones', 'Camera', 'Aerial 4K HDR drones and handheld gimbals', 5],
  ['Fashion & Sportswear', 'fashion', 'Shirt', 'Original footwear and athletic apparel', 6],
].map(([name, slug, icon, description, sortOrder]) => ({ name: String(name), slug: String(slug), icon: String(icon), description: String(description), sortOrder: Number(sortOrder) })) as SeedCategory[];

export const UNIVERSAL_CATEGORIES: SeedCategory[] = [
  ['Electronics & Computers', 'electronics-computers', 'Laptop', 'Laptops, desktop PCs, PC parts, monitors, and computer accessories.', 1],
  ['Mobile Phones & Accessories', 'mobile-phones-accessories', 'Smartphone', 'Smartphones, tablets, phone cases, fast chargers, and smart wearables.', 2],
  ['Fashion & Clothing', 'fashion-clothing', 'Shirt', "Men's, women's, and kids' apparel, casual wear, and formal outfits.", 3],
  ['Shoes & Bags', 'shoes-bags', 'Footprints', 'Running shoes, casual sneakers, leather boots, backpacks, and luxury handbags.', 4],
  ['Beauty & Personal Care', 'beauty-personal-care', 'Sparkles', 'Skincare, fragrances, makeup, hair care, and grooming essentials.', 5],
  ['Health & Wellness', 'health-wellness', 'HeartPulse', 'Vitamins, supplements, fitness gear, medical monitors, and wellness tea.', 6],
  ['Home & Living', 'home-living', 'Home', 'Home decor, bedsheets, smart lighting, curtains, and air purifiers.', 7],
  ['Furniture', 'furniture', 'Armchair', 'Sofas, ergonomic office chairs, dining tables, beds, and storage cabinets.', 8],
  ['Kitchen & Dining', 'kitchen-dining', 'Utensils', 'Cookware sets, blenders, espresso machines, dinnerware, and cutlery.', 9],
  ['Groceries & Food', 'groceries-food', 'Apple', 'Fresh produce, beverages, organic snacks, pantry essentials, and coffee beans.', 10],
  ['Baby & Kids', 'baby-kids', 'Baby', 'Baby strollers, car seats, infant nutrition, baby care, and nursery items.', 11],
  ['Toys & Games', 'toys-games', 'Gamepad2', 'Board games, Lego & building sets, gaming consoles, action figures, and puzzles.', 12],
  ['Sports & Outdoors', 'sports-outdoors', 'Trophy', 'Gym equipment, camping tents, hiking boots, cycling gear, and swimsuits.', 13],
  ['Automotive Accessories', 'automotive-accessories', 'Car', 'Dash cameras, car chargers, interior organizers, detailing waxes, and helmets.', 14],
  ['Books & Stationery', 'books-stationery', 'BookOpen', 'Bestselling novels, educational textbooks, journals, luxury pens, and art supplies.', 15],
  ['Office Supplies', 'office-supplies', 'Briefcase', 'Paper, printers, shredders, filing cabinets, and office stationery.', 16],
  ['Pet Supplies', 'pet-supplies', 'Dog', 'Cat and dog food, grooming tools, scratching posts, toys, and pet beds.', 17],
  ['Garden & Outdoor', 'garden-outdoor', 'Flower2', 'Planters, outdoor lighting, gardening shears, hoses, and BBQ grills.', 18],
  ['Tools & Home Improvement', 'tools-home-improvement', 'Wrench', 'Power drills, hardware toolkits, safety gloves, ladders, and plumbing supplies.', 19],
  ['Jewelry & Watches', 'jewelry-watches', 'Watch', 'Precious necklaces, rings, earrings, luxury chronographs, and bracelets.', 20],
  ['Digital Products', 'digital-products', 'Binary', 'Software licenses, online courses, digital gift cards, and eBooks.', 21],
  ['Handmade Products', 'handmade-products', 'Palette', 'Artisanal crafts, woven textiles, handmade pottery, and local souvenirs.', 22],
  ['Gifts & Flowers', 'gifts-flowers', 'Gift', 'Fresh floral bouquets, festive gift hampers, customized greeting cards.', 23],
  ['Musical Instruments', 'musical-instruments', 'Music', 'Acoustic guitars, digital pianos, violins, drums, and DJ audio controllers.', 24],
  ['Travel Accessories', 'travel-accessories', 'Luggage', 'Hard-shell suitcases, passport covers, neck pillows, and universal travel adapters.', 25],
  ['Other Products', 'other-products', 'Package', 'General merchandise, seasonal seasonal items, and novelties.', 26],
  ['Gaming & Consoles', 'gaming-consoles', 'Gamepad2', 'Gaming consoles, mechanical keyboards, controllers, and immersive gaming accessories.', 27],
  ['Cameras & Photography', 'cameras-photography', 'Camera', 'Mirrorless cameras, action cameras, drones, lenses, and photography accessories.', 28],
  ['Smart Home', 'smart-home', 'House', 'Connected lighting, security cameras, smart speakers, and home automation devices.', 29],
  ['Home Appliances', 'home-appliances', 'Refrigerator', 'Reliable appliances for cooking, cleaning, cooling, and everyday home comfort.', 30],
  ['Cleaning & Household', 'cleaning-household', 'Sparkles', 'Cleaning tools, laundry essentials, storage solutions, and household supplies.', 31],
  ['Travel & Luggage', 'travel-luggage', 'Luggage', 'Travel bags, organizers, luggage sets, adapters, and everyday commuter accessories.', 32],
  ['Pet Care', 'pet-care', 'Dog', 'Quality food, grooming products, beds, toys, and accessories for beloved pets.', 33],
  ['Automotive', 'automotive', 'Car', 'Vehicle electronics, maintenance tools, safety equipment, and driving accessories.', 34],
].map(([name, slug, icon, description, sortOrder]) => ({ name: String(name), slug: String(slug), icon: String(icon), description: String(description), sortOrder: Number(sortOrder) })) as SeedCategory[];

export const UNIVERSAL_SUBCATEGORIES: SeedCategory[] = [
  ['Laptops & Ultrabooks', 'laptops-ultrabooks', 'Laptop', 'Flagship performance, thin & light, and creator notebooks', 1, 'electronics-computers'],
  ['Computer Components', 'computer-components', 'Cpu', 'CPUs, GPUs, motherboards, RAM, and internal SSDs', 2, 'electronics-computers'],
  ['Audio & Headphones', 'audio-headphones', 'Headphones', 'Studio acoustics, wireless earbuds, and soundbars', 3, 'electronics-computers'],
  ['Smartphones', 'smartphones', 'Smartphone', 'Flagship iOS and Android mobile phones', 1, 'mobile-phones-accessories'],
  ['Tablets & e-Readers', 'tablets-ereaders', 'Tablet', 'Productivity tablets, iPads, and digital readers', 2, 'mobile-phones-accessories'],
  ['Smartwatches & Bands', 'smartwatches-bands', 'Watch', 'GPS sports trackers and health watches', 3, 'mobile-phones-accessories'],
  ["Men's Fashion", 'mens-fashion', 'Shirt', "Men's shirts, pants, jackets, and sportswear", 1, 'fashion-clothing'],
  ["Women's Fashion", 'womens-fashion', 'Sparkles', "Dresses, blouses, skirts, and activewear", 2, 'fashion-clothing'],
].map(([name, slug, icon, description, sortOrder, parentSlug]) => ({ name: String(name), slug: String(slug), icon: String(icon), description: String(description), sortOrder: Number(sortOrder), parentSlug: String(parentSlug) })) as SeedCategory[];

export const SEED_ATTRIBUTES: SeedAttribute[] = [
  { categorySlug: 'fashion-clothing', name: 'Clothing Size', code: 'size', type: 'select', required: true, filterable: true, variantOption: true, sortOrder: 1, options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  { categorySlug: 'fashion-clothing', name: 'Color', code: 'color', type: 'select', required: true, filterable: true, variantOption: true, sortOrder: 2, options: ['Black', 'White', 'Navy Blue', 'Red', 'Heather Gray', 'Olive Green'] },
  { categorySlug: 'fashion-clothing', name: 'Material Fabric', code: 'material', type: 'text', filterable: true, sortOrder: 3 },
  { categorySlug: 'electronics-computers', name: 'Brand Name', code: 'brand', type: 'text', required: true, filterable: true, sortOrder: 1 },
  { categorySlug: 'electronics-computers', name: 'RAM Capacity', code: 'ram', type: 'select', filterable: true, variantOption: true, sortOrder: 2, options: ['8GB', '16GB', '32GB', '36GB', '64GB', '128GB'] },
  { categorySlug: 'electronics-computers', name: 'Internal Storage', code: 'storage', type: 'select', filterable: true, variantOption: true, sortOrder: 3, options: ['256GB SSD', '512GB SSD', '1TB NVMe', '2TB NVMe'] },
  { categorySlug: 'electronics-computers', name: 'Processor CPU', code: 'processor', type: 'text', filterable: true, sortOrder: 4 },
  { categorySlug: 'laptops-ultrabooks', name: 'Color', code: 'color', type: 'select', filterable: true, variantOption: true, sortOrder: 1, options: ['Platinum', 'Black'] },
  { categorySlug: 'furniture', name: 'Primary Material', code: 'material', type: 'text', filterable: true, sortOrder: 1 },
  { categorySlug: 'furniture', name: 'Dimensions (W x H x L)', code: 'dimensions', type: 'text', sortOrder: 2 },
  { categorySlug: 'furniture', name: 'Assembly Required', code: 'assembly_required', type: 'boolean', sortOrder: 3 },
  { categorySlug: 'groceries-food', name: 'Net Weight', code: 'net_weight', type: 'text', sortOrder: 1 },
  { categorySlug: 'groceries-food', name: 'Expiration Date', code: 'expiration_date', type: 'date', sortOrder: 2 },
  { categorySlug: 'books-stationery', name: 'Author', code: 'author', type: 'text', required: true, filterable: true, sortOrder: 1 },
  { categorySlug: 'books-stationery', name: 'ISBN Number', code: 'isbn', type: 'text', sortOrder: 2 },
];

const brand = (name: string, slug: string, country: string, website: string, description: string, sortOrder: number): SeedBrand => {
  let domain = slug
  try {
    domain = new URL(website).hostname.replace(/^www\./, '')
  } catch {
    // Keep the stable brand slug when a seed website is not a valid URL.
  }

  return {
    name,
    slug,
    country,
    website,
    description,
    sortOrder,
    // Each brand gets an icon from its own website domain. Do not use a
    // generic lifestyle photo as a logo: it makes every brand look identical.
    logoUrl: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`,
    seoTitle: `${name} Official Store | TYUSHOP`,
    seoDescription: description,
    translations: [
      { locale: 'en', name, description },
      { locale: 'km', name: `${name} (${name})`, description },
    ],
  }
}

export const SEED_BRANDS: SeedBrand[] = [
  brand('Apple', 'apple', 'United States', 'https://www.apple.com', 'World-renowned personal technology, MacBook Pro, Apple Watch Ultra, and Apple Silicon ecosystems.', 1),
  brand('Sony', 'sony', 'Japan', 'https://www.sony.com', 'Pioneering Japanese acoustic engineering, WH-1000XM5 wireless noise cancelling, and pro audio.', 2),
  brand('Samsung', 'samsung', 'South Korea', 'https://www.samsung.com', 'Galaxy S24 Ultra AI Smartphones, Dynamic AMOLED displays, and next-gen mobile innovations.', 3),
  brand('Nike', 'nike', 'United States', 'https://www.nike.com', 'World leader in athletic footwear, Alphafly road racing innovations, and performance gear.', 4),
  brand('Anker', 'anker', 'United States', 'https://www.anker.com', "The world's #1 mobile charging brand, PowerLine endurance cables, and GaN fast chargers.", 5),
  brand('Xiaomi', 'xiaomi', 'China', 'https://www.mi.com', 'Smart living ecosystem, wireless dual-mode silent computer peripherals, and IoT lifestyle hardware.', 6),
  brand('JBL', 'jbl', 'United States', 'https://www.jbl.com', 'Bold styling, rich JBL Pro Sound, IP67 waterproof Bluetooth speakers, and portable audio.', 7),
  brand('MegaBasics', 'megabasics', 'Cambodia', 'https://tyushop.blog/brands/megabasics', 'Everyday insulated travel tumblers, stainless steel bottles, and minimalist lifestyle essentials.', 8),
  brand('Aura Silk', 'aura-silk', 'Cambodia', 'https://tyushop.blog/brands/aura-silk', 'Artisanal silk blouses, breathable linen dresses, and elegant contemporary womenswear.', 9),
  brand('UrbanPulse', 'urbanpulse', 'Singapore', 'https://urbanpulse.asia', 'Athleisure, dynamic streetwear, high-performance denim, and active lifestyle apparel.', 10),
  brand('Apex Tech', 'apex-tech', 'Taiwan', 'https://apextech.io', 'Flagship laptops, computer peripherals, high-speed NVMe storage, and productivity hardware.', 11),
  brand('Lumina Audio', 'lumina-audio', 'Japan', 'https://luminaaudio.jp', 'Audiophile-grade wireless headphones, active noise-canceling earbuds, and studio monitors.', 12),
  brand('Terra Living', 'terra-living', 'Cambodia', 'https://tyushop.blog/brands/terra-living', 'Solid teak and Scandinavian inspired furniture, ergonomic desk setups, and sustainable home decor.', 13),
  brand('Botanica Care', 'botanica-care', 'France', 'https://botanicacare.fr', 'Organic botanical skincare, clean cosmetics, and rejuvenating mineral sunscreens.', 14),
  brand('KhmerCraft Heritage', 'khmercraft-heritage', 'Cambodia', 'https://tyushop.blog/brands/khmercraft', 'Authentic handmade Cambodian crafts, traditional krama scarves, and hand-carved stone art.', 15),
  brand('Lenovo', 'lenovo', 'China', 'https://www.lenovo.com', 'Business ThinkPad laptops, Yoga convertibles, and dependable productivity hardware.', 16),
  brand('Dell', 'dell', 'United States', 'https://www.dell.com', 'Precision workstations, XPS laptops, and dependable business computing.', 17),
  brand('HP', 'hp', 'United States', 'https://www.hp.com', 'Everyday laptops, premium Spectre devices, and trusted home-office technology.', 18),
  brand('ASUS', 'asus', 'Taiwan', 'https://www.asus.com', 'Creator laptops, gaming hardware, and innovative everyday computing products.', 19),
  brand('Acer', 'acer', 'Taiwan', 'https://www.acer.com', 'Lightweight laptops, gaming monitors, and practical technology for work and study.', 20),
  brand('Microsoft', 'microsoft', 'United States', 'https://www.microsoft.com', 'Surface laptops, productivity software, and modern workplace technology.', 21),
  brand('Razer', 'razer', 'Singapore', 'https://www.razer.com', 'High-performance gaming laptops, mice, keyboards, and immersive gaming gear.', 22),
  brand('Google', 'google', 'United States', 'https://store.google.com', 'Pixel smartphones, intelligent cameras, and helpful Google hardware experiences.', 23),
  brand('OnePlus', 'oneplus', 'China', 'https://www.oneplus.com', 'Fast, fluid smartphones with premium displays, cameras, and performance.', 24),
  brand('OPPO', 'oppo', 'China', 'https://www.oppo.com', 'Camera-focused smartphones, fast charging, and sleek modern mobile design.', 25),
  brand('Honor', 'honor', 'China', 'https://www.honor.com', 'Innovative smartphones with vivid displays, durable design, and intelligent features.', 26),
  brand('Nothing', 'nothing', 'United Kingdom', 'https://nothing.tech', 'Distinctive smartphones and audio products with transparent, thoughtful design.', 27),
  brand('Motorola', 'motorola', 'United States', 'https://www.motorola.com', 'Reliable Android smartphones with clean software and long-lasting battery life.', 28),
  brand('Huawei', 'huawei', 'China', 'https://consumer.huawei.com', 'Smartphones, wearables, and connected devices with elegant industrial design.', 29),
  brand('Bose', 'bose', 'United States', 'https://www.bose.com', 'Premium headphones and speakers engineered for immersive everyday listening.', 30),
  brand('Sennheiser', 'sennheiser', 'Germany', 'https://www.sennheiser-hearing.com', 'Precision audio engineering for music lovers, creators, and professionals.', 31),
  brand('Marshall', 'marshall', 'United Kingdom', 'https://www.marshall.com', 'Iconic rock-and-roll styling with powerful portable and home audio.', 32),
  brand('Sonos', 'sonos', 'United States', 'https://www.sonos.com', 'Multi-room speakers and home audio built for rich, connected listening.', 33),
  brand('Audio-Technica', 'audio-technica', 'Japan', 'https://www.audio-technica.com', 'Professional headphones, microphones, turntables, and trusted studio audio.', 34),
  brand('Beats', 'beats', 'United States', 'https://www.beatsbydre.com', 'Expressive wireless headphones and earbuds with energetic sound and style.', 35),
  brand('Logitech', 'logitech', 'Switzerland', 'https://www.logitech.com', 'Reliable mice, keyboards, webcams, and gaming peripherals for every desk.', 36),
  brand('Garmin', 'garmin', 'United States', 'https://www.garmin.com', 'GPS smartwatches and fitness technology for active lifestyles and adventure.', 37),
  brand('Fitbit', 'fitbit', 'United States', 'https://www.fitbit.com', 'Simple, friendly health and activity tracking for everyday wellness.', 38),
  brand('Amazfit', 'amazfit', 'China', 'https://www.amazfit.com', 'Affordable GPS smartwatches with health tracking and long battery life.', 39),
  brand('DJI', 'dji', 'China', 'https://www.dji.com', 'Advanced drones, gimbals, and aerial imaging tools for creators and explorers.', 40),
  brand('GoPro', 'gopro', 'United States', 'https://gopro.com', 'Rugged action cameras and accessories for capturing life on the move.', 41),
  brand('Insta360', 'insta360', 'China', 'https://www.insta360.com', 'Creative 360-degree cameras and intelligent action imaging tools.', 42),
  brand('Canon', 'canon', 'Japan', 'https://www.canon.com', 'Cameras, lenses, and imaging solutions for creators and professionals.', 43),
  brand('Fujifilm', 'fujifilm', 'Japan', 'https://fujifilm.com', 'Beautiful mirrorless cameras, lenses, and instant photography products.', 44),
  brand('Adidas', 'adidas', 'Germany', 'https://www.adidas.com', 'Performance footwear, sportswear, and iconic everyday athletic style.', 45),
  brand('New Balance', 'new-balance', 'United States', 'https://www.newbalance.com', 'Comfortable performance shoes and timeless lifestyle footwear.', 46),
  brand("Levi's", 'levis', 'United States', 'https://www.levi.com', 'Original denim, timeless jeans, and durable everyday clothing.', 47),
  brand('Uniqlo', 'uniqlo', 'Japan', 'https://www.uniqlo.com', 'Simple, high-quality LifeWear designed for everyday comfort.', 48),
  brand('The North Face', 'the-north-face', 'United States', 'https://www.thenorthface.com', 'Outdoor apparel, insulated jackets, and gear built for exploration.', 49),
  brand('Puma', 'puma', 'Germany', 'https://www.puma.com', 'Sport-inspired footwear, apparel, and performance lifestyle products.', 50),
  brand('Zara', 'zara', 'Spain', 'https://www.zara.com', 'Contemporary fashion with versatile silhouettes and seasonal collections.', 51),
  brand('Dyson', 'dyson', 'United Kingdom', 'https://www.dyson.com', 'Powerful cordless vacuums and home technology designed for deep everyday cleaning.', 52),
  brand('Philips', 'philips', 'Netherlands', 'https://www.philips.com', 'Trusted home appliances, smart lighting, and practical everyday technology.', 53),
  brand('Casio', 'casio', 'Japan', 'https://www.casio.com', 'Reliable watches, calculators, and electronics built for everyday durability.', 54),
  brand('Yamaha', 'yamaha', 'Japan', 'https://www.yamaha.com', 'Musical instruments and audio equipment for learners, creators, and performers.', 55),
  brand('Amazon', 'amazon', 'United States', 'https://www.amazon.com', 'Kindle reading devices and digital experiences designed for comfortable reading.', 56),
  brand('DeWalt', 'dewalt', 'United States', 'https://www.dewalt.com', 'Professional power tools and jobsite equipment built for dependable performance.', 57),
  brand('FURminator', 'furminator', 'United States', 'https://www.furminator.com', 'Specialized pet grooming tools for healthy coats and comfortable care.', 58),
  brand('KONG', 'kong', 'United States', 'https://www.kongcompany.com', 'Durable enrichment toys and pet products for active dogs and cats.', 59),
  brand('Coleman', 'coleman', 'United States', 'https://www.coleman.com', 'Camping equipment and outdoor essentials for comfortable adventures.', 60),
  brand('Samsonite', 'samsonite', 'Luxembourg', 'https://www.samsonite.com', 'Durable luggage and travel products made for frequent journeys.', 61),
  brand('CeraVe', 'cerave', 'United States', 'https://www.cerave.com', 'Dermatologist-developed skincare with ceramides for gentle daily care.', 62),
  brand('Graco', 'graco', 'United States', 'https://www.gracobaby.com', 'Trusted baby gear including strollers, car seats, and travel systems.', 63),
  brand('IKEA', 'ikea', 'Sweden', 'https://www.ikea.com', 'Functional Scandinavian furniture and home products for everyday living.', 64),
  brand('Moleskine', 'moleskine', 'Italy', 'https://www.moleskine.com', 'Premium notebooks and stationery for ideas, planning, and creative work.', 65),
  brand('Lavazza', 'lavazza', 'Italy', 'https://www.lavazza.com', 'Italian coffee blends for espresso, filter, and everyday brewing.', 66),
  brand('Omron', 'omron', 'Japan', 'https://www.omronhealthcare.com', 'Clinically validated home health monitoring devices and wellness technology.', 67),
  brand('Ninja', 'ninja', 'United States', 'https://www.sharkninja.com', 'Powerful kitchen appliances for blending, cooking, and everyday meal preparation.', 68),
  brand('Weber', 'weber', 'United States', 'https://www.weber.com', 'Outdoor grills and cooking equipment for dependable backyard meals.', 69),
];

export const gallery = (ids: string[]): string[] => ids.map((id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`);

// Additional catalog products start with one representative photo. Keep their
// detail pages useful by giving every department a small, curated gallery.
// These are catalog imagery pools, not color claims; real color choices remain
// represented by product variants when a product defines them.
export const DEPARTMENT_GALLERY_POOLS: Record<string, string[]> = {
  'laptops-ultrabooks': ['1496181133206-80ce9b88a853', '1517336714731-489689fd1ca8', '1541807084-5c52b6b3adef', '1603302576837-37561b2e2302'],
  smartphones: ['1511707171634-5f897ff02aa9', '1598327105666-5b89351aff97', '1556656793-08538906a9f8', '1565849904461-04a58ad377e0'],
  'audio-headphones': ['1505740420928-5e560c06d30e', '1484704849700-f032a568e944', '1524678606370-a47ad25cb82a', '1545454675-3531b543be5d'],
  'smartwatches-bands': ['1523275335684-37898b6baf30', '1508685096489-7aacd43bd3b1', '1434493789847-2f02dc6ca35d'],
  drones: ['1527977966376-1c8408f9f108', '1473968512647-3e447244af8f', '1508614589041-895b88991e3e'],
  'cameras-photography': ['1512790182412-b19e6d62bc39', '1516035069371-29a1b244cc32', '1508614589041-895b88991e3e', '1473968512647-3e447244af8f'],
  'mobile-phones-accessories': ['1583863788434-e58a36330cf0', '1527864550417-7fd91fc51a46', '1511707171634-5f897ff02aa9'],
  'electronics-computers': ['1527864550417-7fd91fc51a46', '1615663245857-ac93bb7c39e7', '1496181133206-80ce9b88a853'],
  'shoes-bags': ['1542291026-7eec264c27ff', '1608231387042-66d1773070a5', '1595950653106-6c9ebd614d3a'],
  'mens-fashion': ['1529139574466-a303027c1d8b', '1521572163474-6864f9cf17ab', '1496747611176-843222e1e57c'],
  'womens-fashion': ['1496747611176-843222e1e57c', '1521572163474-6864f9cf17ab', '1529139574466-a303027c1d8b'],
};

// Category-specific secondary views used only when a seeded product has one
// primary photo. The primary product photo is always kept first.
export const CATEGORY_COVERAGE_GALLERY_POOLS: Record<string, string[]> = {
  audio: ['1505740420928-5e560c06d30e', '1484704849700-f032a568e944', '1524678606370-a47ad25cb82a'],
  automotive: ['1492144534655-ae79c964c9d7', '1502877338535-766e1452684a', '1493238792000-8113da705763'],
  'automotive-accessories': ['1485965120184-e220f721d03e', '1511919884226-fd3cad34687c', '1492144534655-ae79c964c9d7'],
  'baby-kids': ['1596461404969-9ae70f2830c1', '1503919545889-aef636e10ad4', '1555252333-9f8e92e65df9'],
  'beauty-personal-care': ['1598440947619-2c35fc9aa908', '1522337360788-8b13dee7a37e', '1515377905703-c4788e51af15'],
  'books-stationery': ['1512820790803-83ca734da794', '1544947950-fa07a98d237f', '1495446815901-a7297e633e8d'],
  'cleaning-household': ['1558618666-fcd25c85cd64', '1581578731548-c64695cc6952', '1558618666-fcd25c85cd64'],
  'computer-components': ['1591488320449-011701bb6704', '1591488320449-011701bb6704', '1527864550417-7fd91fc51a46'],
  'digital-products': ['1516321318423-f06f85e504b3', '1550751827-4bd374c3f58b', '1521737604893-d14cc237f11d'],
  'fashion-clothing': ['1529139574466-a303027c1d8b', '1521572163474-6864f9cf17ab', '1496747611176-843222e1e57c'],
  fashion: ['1521572163474-6864f9cf17ab', '1496747611176-843222e1e57c', '1529139574466-a303027c1d8b'],
  furniture: ['1555041469-a586c61ea9bc', '1567016432779-094069958ea5', '1493663284031-b7e3aefcae8e'],
  'gaming-consoles': ['1593305841991-05c297ba4575', '1542751371-adc38448a05e', '1593305841991-05c297ba4575'],
  'garden-outdoor': ['1416879595882-3373a0480b5b', '1585320806297-9794b3e4eeae', '1416879595882-3373a0480b5b'],
  'gifts-flowers': ['1563241527-3004b7be0ffd', '1513475382585-d06e58bcb0e0', '1490750967868-88aa4486c946'],
  'groceries-food': ['1542838132-92c53300491e', '1513104890138-7c749659a591', '1495474472287-4d71bcdd2085'],
  'handmade-products': ['1452860606245-08befc0ff44b', '1528698827591-e19ccd7bc23d', '1494438639946-1ebd1d20bf85'],
  'health-wellness': ['1505751172876-fa1923c5c528', '1517836357463-d25dfeac3438', '1505751172876-fa1923c5c528'],
  'home-living': ['1484101403633-562f891dc89a', '1513694203232-719a280e022f', '1505693416388-ac5ce068fe85'],
  'home-appliances': ['1581091226825-a6a2a5aee158', '1556911220-bff31c812dba', '1556742049-0cfed4f6a45d'],
  'jewelry-watches': ['1515562141207-7a88fb7ce338', '1523275335684-37898b6baf30', '1508685096489-7aacd43bd3b1'],
  'kitchen-dining': ['1556911220-bff31c812dba', '1556909114-f6e7ad7d3136', '1495474472287-4d71bcdd2085'],
  laptops: ['1496181133206-80ce9b88a853', '1517336714731-489689fd1ca8', '1541807084-5c52b6b3adef', '1603302576837-37561b2e2302'],
  'musical-instruments': ['1525201548942-d8732f6617a0', '1511379938547-c1f69419868d', '1460039230329-eb070fc6c77c'],
  'office-supplies': ['1450101499163-c8848c66ca85', '1497366811353-6870744d04b2', '1450101499163-c8848c66ca85'],
  'other-products': ['1523275335684-37898b6baf30', '1503602642458-232111445657', '1556742049-0cfed4f6a45d'],
  'pet-care': ['1450778869180-41d0601e046e', '1548199973-03cce0bbc87b', '1450778869180-41d0601e046e'],
  'pet-supplies': ['1548199973-03cce0bbc87b', '1450778869180-41d0601e046e', '1583337130417-3346a1be7dee'],
  'smart-home': ['1518770660439-4636190af475', '1558008258-3256797b43f3', '1558089687-f282ffcbc126'],
  'sports-outdoors': ['1461896836934-ffe607ba8211', '1534438327276-14e5300c3a48', '1552674605-db6ffd4facb5'],
  'tablets-ereaders': ['1544244015-0df4b3ffc6b0', '1561154464-82e9adf32764', '1531297484001-80022131f5a1'],
  'tools-home-improvement': ['1504148455328-c376907d081c', '1527864550417-7fd91fc51a46', '1591488320449-011701bb6704'],
  'toys-games': ['1596461404969-9ae70f2830c1', '1560969184-10fe8719e047', '1596461404969-9ae70f2830c1'],
  'travel-luggage': ['1553531384-cc64ac80f931', '1500530855697-b586d89ba3ee', '1488646953014-85cb44e25828'],
  wearables: ['1523275335684-37898b6baf30', '1508685096489-7aacd43bd3b1', '1434493789847-2f02dc6ca35d'],
};

export interface CategoryCoverageProduct {
  name: string;
  brand: string;
  price: number;
  discountPrice: number;
  description: string;
  imageIds: string[];
  specifications: Record<string, string>;
}

const categoryCoverageProduct = (
  name: string,
  brand: string,
  price: number,
  discountPrice: number,
  description: string,
  imageIds: string[],
  specifications: Record<string, string>,
): CategoryCoverageProduct => ({ name, brand, price, discountPrice, description, imageIds, specifications });

// These are named catalog products for categories that previously received a
// generic placeholder. Keep the image selection deterministic and relevant to
// the category so the product title, category, and image tell the same story.
export const CATEGORY_COVERAGE_PRODUCTS: Record<string, CategoryCoverageProduct> = {
  audio: categoryCoverageProduct('Sony WH-1000XM5 Wireless Headphones', 'Sony', 399, 349, 'Premium noise-cancelling headphones with detailed sound, multipoint Bluetooth, and a comfortable all-day fit.', ['1505740420928-5e560c06d30e', '1484704849700-f032a568e944'], { Connectivity: 'Bluetooth 5.2', Battery: 'Up to 30 hours', Feature: 'Active noise cancellation' }),
  automotive: categoryCoverageProduct('Garmin Dash Cam Mini 3', 'Garmin', 169, 149, 'Compact vehicle camera with clear recording, automatic incident detection, and discreet windshield mounting.', ['1492144534655-ae79c964c9d7'], { Video: '1440p HDR', Storage: 'microSD', Connectivity: 'Wi-Fi' }),
  'automotive-accessories': categoryCoverageProduct('Anker 323 Car Charger', 'Anker', 29, 24, 'Dual-port car charger with reliable USB-C power delivery for phones, tablets, and navigation devices.', ['1485965120184-e220f721d03e'], { Ports: 'USB-C and USB-A', Output: '52.5W total', Protection: 'MultiProtect safety system' }),
  'baby-kids': categoryCoverageProduct('Graco Modes Nest Travel System', 'Graco', 399, 359, 'Convertible stroller and infant car-seat travel system designed for comfortable everyday family travel.', ['1596461404969-9ae70f2830c1'], { Use: 'Infant to toddler', Feature: 'Adjustable stroller', Safety: 'Five-point harness' }),
  'beauty-personal-care': categoryCoverageProduct('CeraVe Hydrating Facial Cleanser', 'CeraVe', 18, 15, 'Gentle daily cleanser with a hydrating formula for normal to dry skin and a clean, comfortable finish.', ['1598440947619-2c35fc9aa908'], { Size: '236ml', Skin: 'Normal to dry', Formula: 'Fragrance free' }),
  'books-stationery': categoryCoverageProduct('Moleskine Classic Hardcover Notebook', 'Moleskine', 24, 20, 'Premium ruled notebook for planning, study notes, journaling, and everyday creative work.', ['1512820790803-83ca734da794'], { Pages: '240', Format: 'Large ruled', Cover: 'Hardcover' }),
  'cleaning-household': categoryCoverageProduct('Dyson V15 Detect Cordless Vacuum', 'Dyson', 749, 699, 'Cordless vacuum with powerful suction, laser dust detection, and versatile cleaning heads for the home.', ['1558618666-fcd25c85cd64'], { Runtime: 'Up to 60 minutes', Filter: 'Whole-machine HEPA', Feature: 'Laser dust detection' }),
  'computer-components': categoryCoverageProduct('Samsung 990 PRO 2TB NVMe SSD', 'Samsung', 179, 149, 'High-performance PCIe 4.0 NVMe storage for gaming PCs, workstations, and creator systems.', ['1615663245857-ac93bb7c39e7'], { Capacity: '2TB', Interface: 'PCIe 4.0 NVMe', Read: 'Up to 7,450MB/s' }),
  'digital-products': categoryCoverageProduct('Microsoft 365 Personal 1-Year Subscription', 'Microsoft', 69, 59, 'One-year productivity subscription with premium Office applications and cloud storage for personal use.', ['1516321318423-f06f85e504b3'], { License: '12 months', Includes: 'Word, Excel, PowerPoint', Storage: '1TB cloud storage' }),
  'fashion-clothing': categoryCoverageProduct('Uniqlo AIRism Cotton T-Shirt', 'Uniqlo', 29, 24, 'Soft everyday T-shirt with breathable AIRism comfort and a versatile regular fit.', ['1521572163474-6864f9cf17ab'], { Material: 'Cotton blend', Fit: 'Regular', Care: 'Machine washable' }),
  fashion: categoryCoverageProduct('Nike Dri-FIT Academy Training T-Shirt', 'Nike', 39, 32, 'Lightweight performance training shirt with sweat-wicking fabric for everyday sport and active wear.', ['1529139574466-a303027c1d8b'], { Material: 'Polyester', Technology: 'Dri-FIT', Fit: 'Standard' }),
  furniture: categoryCoverageProduct('IKEA MARKUS Office Chair', 'IKEA', 249, 219, 'Ergonomic office chair with adjustable height, lumbar support, and a breathable high-back design.', ['1555041469-a586c61ea9bc'], { Use: 'Office and study', Feature: 'Adjustable lumbar support', Frame: 'Steel and mesh' }),
  'gaming-consoles': categoryCoverageProduct('Sony PlayStation 5 Slim', 'Sony', 499, 459, 'Compact next-generation game console with fast loading, immersive graphics, and a large digital game library.', ['1593305841991-05c297ba4575'], { Storage: '1TB SSD', Resolution: 'Up to 4K', Connectivity: 'Wi-Fi 6' }),
  'garden-outdoor': categoryCoverageProduct('Weber Original Kettle Charcoal Grill', 'Weber', 199, 169, 'Classic kettle grill for outdoor cooking with a durable lid, adjustable vents, and generous cooking space.', ['1416879595882-3373a0480b5b'], { Fuel: 'Charcoal', CookingArea: 'Standard kettle', Feature: 'Adjustable vents' }),
  'gifts-flowers': categoryCoverageProduct('Fujifilm Instax Mini 12 Gift Set', 'Fujifilm', 119, 99, 'Easy-to-use instant camera gift set with automatic exposure and a compact design for celebrations and memories.', ['1513475382585-d06e58bcb0e0'], { Film: 'Instax Mini', Lens: '60mm', Feature: 'Automatic exposure' }),
  'groceries-food': categoryCoverageProduct('Lavazza Qualita Rossa Coffee Beans', 'Lavazza', 16, 13, 'A balanced everyday coffee blend with rich aroma and a smooth finish for home espresso and filter brewing.', ['1542838132-92c53300491e'], { Weight: '1kg', Roast: 'Medium', Format: 'Whole beans' }),
  'handmade-products': categoryCoverageProduct('KhmerCraft Handwoven Krama Scarf', 'KhmerCraft Heritage', 22, 18, 'Handwoven Cambodian krama scarf made by local artisans with a durable cotton weave and traditional styling.', ['1452860606245-08befc0ff44b'], { Material: 'Cotton', Origin: 'Cambodia', Care: 'Hand wash' }),
  'health-wellness': categoryCoverageProduct('Omron M3 Blood Pressure Monitor', 'Omron', 79, 69, 'Clinically validated upper-arm blood pressure monitor with easy readings and a comfortable cuff.', ['1505751172876-fa1923c5c528'], { Measurement: 'Upper arm', Display: 'Digital LCD', Memory: '60 readings' }),
  'home-living': categoryCoverageProduct('Philips Hue White and Color Ambiance Bulb', 'Philips', 59, 49, 'Smart LED bulb with adjustable white tones and millions of colors for comfortable connected lighting.', ['1484101403633-562f891dc89a'], { Socket: 'E27', Control: 'App and voice', Colors: '16 million' }),
  'home-appliances': categoryCoverageProduct('Philips Essential Airfryer XL', 'Philips', 179, 159, 'Large-capacity air fryer for crisp cooking with little oil and simple temperature and timer controls.', ['1581091226825-a6a2a5aee158'], { Capacity: '6.2L', Power: '2000W', Feature: 'Rapid Air technology' }),
  'jewelry-watches': categoryCoverageProduct('Casio G-Shock GA-2100', 'Casio', 119, 99, 'Durable analog-digital watch with shock resistance, slim profile, and reliable everyday timekeeping.', ['1515562141207-7a88fb7ce338'], { Movement: 'Quartz', WaterResistance: '200m', Case: 'Carbon core guard' }),
  'kitchen-dining': categoryCoverageProduct('Ninja Foodi Power Nutri Blender', 'Ninja', 149, 129, 'Powerful countertop blender for smoothies, sauces, and frozen treats with convenient single-serve cups.', ['1556911220-bff31c812dba'], { Power: '1200W', Capacity: '700ml cup', Programs: 'Auto-iQ' }),
  laptops: categoryCoverageProduct('Lenovo ThinkPad X1 Carbon Gen 12', 'Lenovo', 1699, 1549, 'Lightweight business laptop with a high-resolution display, long battery life, and durable carbon-fiber construction.', ['1496181133206-80ce9b88a853'], { Processor: 'Intel Core Ultra 7', RAM: '32GB', Storage: '1TB SSD' }),
  'musical-instruments': categoryCoverageProduct('Yamaha F310 Acoustic Guitar', 'Yamaha', 229, 199, 'Reliable steel-string acoustic guitar with a comfortable neck and balanced tone for learning and performance.', ['1525201548942-d8732f6617a0'], { Body: 'Dreadnought', Strings: 'Steel', Top: 'Spruce' }),
  'office-supplies': categoryCoverageProduct('HP LaserJet Pro M404dn Printer', 'HP', 329, 289, 'Fast monochrome business printer with automatic duplex printing and dependable network connectivity.', ['1450101499163-c8848c66ca85'], { Speed: 'Up to 40ppm', Duplex: 'Automatic', Connectivity: 'Ethernet and USB' }),
  'other-products': categoryCoverageProduct('Anker 737 Power Bank', 'Anker', 149, 129, 'High-capacity portable charger with USB-C fast charging for laptops, phones, tablets, and travel.', ['1523275335684-37898b6baf30'], { Capacity: '24000mAh', Output: '140W', Ports: 'USB-C and USB-A' }),
  'pet-care': categoryCoverageProduct('FURminator Undercoat Deshedding Tool', 'MegaBasics', 39, 34, 'Grooming tool designed to remove loose undercoat hair while keeping regular brushing comfortable for pets.', ['1450778869180-41d0601e046e'], { Use: 'Dogs and cats', Coat: 'Medium to long', Feature: 'Stainless steel edge' }),
  'pet-supplies': categoryCoverageProduct('KONG Classic Dog Toy', 'MegaBasics', 18, 15, 'Durable natural rubber enrichment toy that can be filled with treats for supervised play and mental stimulation.', ['1548199973-03cce0bbc87b'], { Material: 'Natural rubber', Use: 'Chew and enrichment', Size: 'Medium' }),
  'smart-home': categoryCoverageProduct('Google Nest Hub 2nd Gen', 'Google', 99, 89, 'Smart display for music, routines, compatible home controls, and helpful hands-free assistance.', ['1518770660439-4636190af475'], { Display: '7-inch', Control: 'Google Assistant', Connectivity: 'Wi-Fi' }),
  'sports-outdoors': categoryCoverageProduct('Coleman Sundome Camping Tent', 'Coleman', 129, 109, 'Easy-to-set-up dome tent with weather protection and practical ventilation for weekend camping trips.', ['1461896836934-ffe607ba8211'], { Capacity: '4 person', Setup: 'Fast pitch', Feature: 'WeatherTec protection' }),
  'tablets-ereaders': categoryCoverageProduct('Amazon Kindle Paperwhite', 'Amazon', 159, 139, 'Waterproof e-reader with a glare-free display, adjustable warm light, and weeks of battery life.', ['1544244015-0df4b3ffc6b0'], { Display: '6.8-inch', Storage: '16GB', WaterResistance: 'IPX8' }),
  'tools-home-improvement': categoryCoverageProduct('DeWalt 20V MAX Cordless Drill', 'MegaBasics', 139, 119, 'Compact cordless drill and driver with variable speed, LED work light, and dependable battery platform.', ['1504148455328-c376907d081c'], { Voltage: '20V MAX', Chuck: '13mm', Feature: 'Two-speed gearbox' }),
  'toys-games': categoryCoverageProduct('LEGO Classic Creative Brick Box', 'MegaBasics', 49, 42, 'Colorful creative building set with assorted bricks and pieces for open-ended play and learning.', ['1596461404969-9ae70f2830c1'], { Pieces: '790+', Age: '4+', Theme: 'Creative building' }),
  'travel-luggage': categoryCoverageProduct('Samsonite Omni PC Hardside Spinner', 'MegaBasics', 169, 149, 'Durable hard-shell spinner suitcase with expandable packing space, TSA lock, and smooth rolling wheels.', ['1553531384-cc64ac80f931'], { Size: '24-inch', Shell: 'Polycarbonate', Security: 'TSA combination lock' }),
  wearables: categoryCoverageProduct('Apple Watch Series 10', 'Apple', 399, 369, 'Slim smartwatch with health insights, workout tracking, notifications, and a bright edge-to-edge display.', ['1523275335684-37898b6baf30'], { Display: 'Wide-angle OLED', Connectivity: 'GPS', WaterResistance: '50m' }),
};

interface AdditionalProductSeed {
  name: string;
  slug: string;
  sku: string;
  legacyCategorySlug: string;
  universalCategorySlug: string;
  brand: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  stockQuantity: number;
  rating: number;
  reviewsCount: number;
  photoIds: string[];
  imageUrl?: string;
  galleryUrls?: string[];
  productType?: 'simple' | 'variable' | 'digital' | 'bundle';
  variants?: SeedVariant[];
  specifications: Record<string, string>;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isFlashSale?: boolean;
  isNewArrival?: boolean;
}

const additionalProduct = (product: AdditionalProductSeed): SeedProduct => {
  // Keep the product's own primary photo first, then add deterministic,
  // category-specific secondary views for the gallery slider.
  const departmentPhotos = DEPARTMENT_GALLERY_POOLS[product.universalCategorySlug] ?? [];
  const galleryPhotoIds = Array.from(new Set([...product.photoIds, ...departmentPhotos])).slice(0, 4);
  const galleryUrls = product.galleryUrls ?? gallery(galleryPhotoIds);
  return {
    ...product,
    discountPrice: product.discountPrice ?? null,
    lowStockThreshold: Math.max(2, Math.ceil(product.stockQuantity / 10)),
    imageUrl: product.imageUrl ?? galleryUrls[0],
    galleryUrls,
    isFeatured: product.isFeatured ?? false,
    isBestSeller: product.isBestSeller ?? false,
    isFlashSale: product.isFlashSale ?? false,
    isNewArrival: product.isNewArrival ?? true,
  };
};

const ADDITIONAL_SEED_PRODUCTS: AdditionalProductSeed[] = [
  {
    name: 'Lenovo ThinkPad X1 Carbon Gen 12', slug: 'lenovo-thinkpad-x1-carbon-gen-12', sku: 'LAP-LEN-X1C12', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'Lenovo',
    description: 'A lightweight business laptop with a bright 14-inch display, long battery life, and durable carbon-fiber construction.', price: 1699, discountPrice: 1549, stockQuantity: 18, rating: 4.8, reviewsCount: 76, photoIds: ['1496181133206-80ce9b88a853'],
    specifications: { Processor: 'Intel Core Ultra 7', RAM: '32GB', Storage: '1TB SSD', Display: '14-inch 2.8K OLED' }, isFeatured: true, isBestSeller: true,
  },
  {
    name: 'Dell XPS 15 Creator Laptop', slug: 'dell-xps-15-creator-laptop', sku: 'LAP-DEL-XPS15', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'Dell',
    description: 'Premium aluminum laptop for creative work with a color-accurate display and dedicated graphics.', price: 1899, discountPrice: 1749, stockQuantity: 12, rating: 4.7, reviewsCount: 54, photoIds: ['1517336714731-489689fd1ca8'],
    specifications: { Processor: 'Intel Core Ultra 7', RAM: '32GB', Storage: '1TB SSD', Graphics: 'NVIDIA RTX 4060' }, isFeatured: true,
  },
  {
    name: 'HP Spectre x360 14 Convertible', slug: 'hp-spectre-x360-14', sku: 'LAP-HP-SPX360', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'HP',
    description: 'A flexible 2-in-1 laptop with a vivid touch display, precision stylus support, and premium metal finish.', price: 1399, discountPrice: 1249, stockQuantity: 16, rating: 4.7, reviewsCount: 49, photoIds: ['1541807084-5c52b6b3adef'],
    specifications: { Processor: 'Intel Core Ultra 7', RAM: '16GB', Storage: '1TB SSD', Display: '14-inch 3K OLED Touch' },
  },
  {
    name: 'ASUS ROG Zephyrus G14 Gaming Laptop', slug: 'asus-rog-zephyrus-g14', sku: 'LAP-ASU-G14-2025', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'ASUS',
    description: 'Compact gaming power with a high-refresh display, modern graphics, and a portable performance-first design.', price: 1799, discountPrice: 1649, stockQuantity: 10, rating: 4.9, reviewsCount: 83, photoIds: ['1603302576837-37561b2e2302'], isBestSeller: true,
    specifications: { Processor: 'AMD Ryzen 9', RAM: '32GB', Storage: '1TB SSD', Graphics: 'NVIDIA RTX 4070', Display: '14-inch 165Hz' },
  },
  {
    name: 'Acer Swift Go 14 OLED Laptop', slug: 'acer-swift-go-14-oled', sku: 'LAP-ACE-SGO14', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'Acer',
    description: 'A slim everyday laptop for study and work with an OLED display, fast charging, and all-day portability.', price: 899, discountPrice: 799, stockQuantity: 25, rating: 4.6, reviewsCount: 61, photoIds: ['1496181133206-80ce9b88a853'],
    specifications: { Processor: 'Intel Core Ultra 5', RAM: '16GB', Storage: '512GB SSD', Display: '14-inch 2.8K OLED' },
  },
  {
    name: 'Microsoft Surface Laptop 6 for Business 15-inch', slug: 'microsoft-surface-laptop-6', sku: 'LAP-MIC-SL6', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'Microsoft',
    description: 'Microsoft Surface Laptop 6 for Business with Intel Core Ultra 7 165H, 16GB LPDDR5x memory, a removable 512GB Gen 4 SSD, and a 15-inch PixelSense touchscreen. Built for professional Windows 11 work with Thunderbolt 4, Wi-Fi 6E, Windows Hello, and up to 19 hours of typical device usage. Available in the official Platinum or Black finishes.', price: 1299, discountPrice: 1149, stockQuantity: 14, rating: 4.6, reviewsCount: 42, photoIds: [], productType: 'variable',
    imageUrl: 'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Platinum-15-BB-00?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253',
    galleryUrls: [
      'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Platinum-15-BB-00?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253',
      'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Platinum-15-BB-01?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253',
      'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Platinum-15-BB-02?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253',
      'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Black-15-BB-00?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253',
      'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Black-15-BB-01?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253',
      'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Black-15-BB-02?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253',
    ],
    variants: [
      { sku: 'LAP-MIC-SL6-PLATINUM', name: 'Platinum · 16GB / 512GB', sellingPrice: 1299, stockQuantity: 8, lowStockThreshold: 2, imageUrl: 'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Platinum-15-BB-00?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253', attributeValues: [{ code: 'color', value: 'Platinum' }] },
      { sku: 'LAP-MIC-SL6-BLACK', name: 'Black · 16GB / 512GB', sellingPrice: 1299, stockQuantity: 6, lowStockThreshold: 2, imageUrl: 'https://cdn-dynmedia-1.microsoft.com/is/image/microsoftcorp/SPZ1B-Black-15-BB-00?bgc=FFFFFFFF&extendN=0.12%2C0.12%2C0.12%2C0.12&fmt=jpg&hei=705&qlt=90&wid=1253', attributeValues: [{ code: 'color', value: 'Black' }] },
    ],
    specifications: {
      Model: 'Surface Laptop 6 for Business (15-inch)',
      Processor: 'Intel Core Ultra 7 165H',
      NPU: 'Intel AI Boost',
      Graphics: 'Intel Arc Graphics',
      Memory: '16GB LPDDR5x RAM',
      Storage: '512GB removable Gen 4 SSD',
      Display: '15-inch PixelSense touchscreen, 2496 x 1664, 201 PPI, 3:2 aspect ratio',
      Battery: 'Up to 19 hours typical device usage',
      Ports: '2 x USB-C USB4 / Thunderbolt 4, USB-A 3.1, 3.5mm headset jack, Surface Connect',
      Connectivity: 'Wi-Fi 6E and Bluetooth 5.3',
      Camera: '1080p Surface Studio Camera with Windows Hello',
      Audio: 'Omnisonic speakers with Dolby Atmos and dual Studio Mics',
      Weight: '3.70 lbs (1.68 kg)',
      OperatingSystem: 'Windows 11 Pro',
      Warranty: '1-year limited hardware warranty',
      Colors: 'Platinum or Black',
    },
  },
  {
    name: 'Razer Blade 15 Gaming Laptop', slug: 'razer-blade-15-gaming-laptop', sku: 'LAP-RAZ-BLADE15', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'Razer',
    description: 'A powerful gaming notebook with a fast display, premium chassis, and graphics performance for demanding titles.', price: 2199, discountPrice: 1999, stockQuantity: 8, rating: 4.8, reviewsCount: 37, photoIds: ['1517336714731-489689fd1ca8'], isFlashSale: true,
    specifications: { Processor: 'Intel Core i9', RAM: '32GB', Storage: '1TB SSD', Graphics: 'NVIDIA RTX 4080', Display: '15.6-inch QHD 240Hz' },
  },
  {
    name: 'Google Pixel 9 Pro 5G Smartphone', slug: 'google-pixel-9-pro-5g', sku: 'PHN-GOO-P9PRO', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'Google',
    description: 'A smart Android phone with a polished camera system, bright display, and helpful on-device Google AI features.', price: 999, discountPrice: 899, stockQuantity: 21, rating: 4.8, reviewsCount: 97, photoIds: ['1511707171634-5f897ff02aa9'], isFeatured: true, isBestSeller: true,
    specifications: { Processor: 'Google Tensor G4', RAM: '16GB', Storage: '256GB', Camera: '50MP Triple Camera', Display: '6.3-inch LTPO OLED' },
  },
  {
    name: 'OnePlus 12 5G Performance Phone', slug: 'oneplus-12-5g-performance-phone', sku: 'PHN-ONE-12-256', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'OnePlus',
    description: 'Fast flagship performance, smooth AMOLED scrolling, and super-fast charging for work, play, and photography.', price: 799, discountPrice: 699, stockQuantity: 23, rating: 4.7, reviewsCount: 68, photoIds: ['1598327105666-5b89351aff97'], isBestSeller: true,
    specifications: { Processor: 'Snapdragon 8 Gen 3', RAM: '16GB', Storage: '256GB', Camera: '50MP Hasselblad Camera', Battery: '5400mAh' },
  },
  {
    name: 'OPPO Find X8 Pro Camera Phone', slug: 'oppo-find-x8-pro-camera-phone', sku: 'PHN-OPP-X8PRO', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'OPPO',
    description: 'A premium camera phone with a vivid display, long battery life, and fast wired and wireless charging.', price: 1099, discountPrice: 999, stockQuantity: 15, rating: 4.7, reviewsCount: 43, photoIds: ['1556656793-08538906a9f8'], isFeatured: true,
    specifications: { Processor: 'MediaTek Dimensity 9400', RAM: '16GB', Storage: '512GB', Camera: 'Hasselblad Quad Camera', Battery: '5910mAh' },
  },
  {
    name: 'HONOR Magic6 Pro AI Smartphone', slug: 'honor-magic6-pro-ai-smartphone', sku: 'PHN-HON-M6PRO', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'Honor',
    description: 'Premium curved-screen smartphone with advanced eye comfort, powerful cameras, and dependable battery endurance.', price: 899, discountPrice: 799, stockQuantity: 17, rating: 4.6, reviewsCount: 39, photoIds: ['1565849904461-04a58ad377e0'],
    specifications: { Processor: 'Snapdragon 8 Gen 3', RAM: '12GB', Storage: '512GB', Camera: '180MP Periscope Telephoto', Display: '6.8-inch OLED' },
  },
  {
    name: 'Nothing Phone 2a Dual SIM', slug: 'nothing-phone-2a-dual-sim', sku: 'PHN-NOT-2A', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'Nothing',
    description: 'A distinctive everyday phone with a clean interface, smooth display, and dependable dual-camera experience.', price: 399, discountPrice: 349, stockQuantity: 30, rating: 4.5, reviewsCount: 74, photoIds: ['1511707171634-5f897ff02aa9'], isFlashSale: true,
    specifications: { Processor: 'MediaTek Dimensity 7200 Pro', RAM: '12GB', Storage: '256GB', Display: '6.7-inch AMOLED 120Hz' },
  },
  {
    name: 'Motorola Edge 50 Ultra', slug: 'motorola-edge-50-ultra', sku: 'PHN-MOT-E50U', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'Motorola',
    description: 'Elegant curved smartphone with a high-resolution camera, wireless charging, and a smooth near-stock Android experience.', price: 749, discountPrice: 649, stockQuantity: 18, rating: 4.6, reviewsCount: 48, photoIds: ['1592899677977-9c10ca588bbd'],
    specifications: { Processor: 'Snapdragon 8s Gen 3', RAM: '16GB', Storage: '512GB', Camera: '50MP Triple Camera', Charging: '125W TurboPower' },
  },
  {
    name: 'Huawei Pura 70 Pro Smartphone', slug: 'huawei-pura-70-pro-smartphone', sku: 'PHN-HUA-P70PRO', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'Huawei',
    description: 'Stylish flagship with a strong low-light camera, premium build, and a bright edge-to-edge display.', price: 899, discountPrice: 829, stockQuantity: 11, rating: 4.5, reviewsCount: 31, photoIds: ['1565849904461-04a58ad377e0'],
    specifications: { Processor: 'Kirin 9010', RAM: '12GB', Storage: '512GB', Camera: '50MP Ultra Lighting Camera', Battery: '5050mAh' },
  },
  {
    name: 'Bose QuietComfort Ultra Headphones', slug: 'bose-quietcomfort-ultra-headphones', sku: 'AUD-BOS-QCU', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Bose',
    description: 'Immersive spatial audio and excellent noise cancellation in a comfortable over-ear design for long listening sessions.', price: 429, discountPrice: 379, stockQuantity: 20, rating: 4.8, reviewsCount: 102, photoIds: ['1505740420928-5e560c06d30e'], isFeatured: true, isBestSeller: true,
    specifications: { Connectivity: 'Bluetooth 5.1', Battery: '24 hours', Audio: 'Immersive Spatial Audio', Microphones: 'Adaptive noise cancellation' },
  },
  {
    name: 'Sennheiser Momentum 4 Wireless', slug: 'sennheiser-momentum-4-wireless', sku: 'AUD-SEN-M4', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Sennheiser',
    description: 'Detailed audiophile sound, adaptive noise cancellation, and an exceptional battery for frequent travelers.', price: 379, discountPrice: 329, stockQuantity: 17, rating: 4.8, reviewsCount: 88, photoIds: ['1484704849700-f032a568e944'], isBestSeller: true,
    specifications: { Connectivity: 'Bluetooth 5.2', Battery: 'Up to 60 hours', Drivers: '42mm dynamic', Codec: 'aptX Adaptive' },
  },
  {
    name: 'Marshall Emberton III Portable Speaker', slug: 'marshall-emberton-iii-portable-speaker', sku: 'AUD-MAR-EMB3', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Marshall',
    description: 'Iconic compact speaker with powerful room-filling sound, rugged construction, and all-day playtime.', price: 179, discountPrice: 159, stockQuantity: 26, rating: 4.7, reviewsCount: 63, photoIds: ['1524678606370-a47ad25cb82a'], isFlashSale: true,
    specifications: { Waterproof: 'IP67', Battery: '32+ hours', Connectivity: 'Bluetooth 5.3', Output: 'Stereo sound' },
  },
  {
    name: 'Sonos Era 100 Smart Speaker', slug: 'sonos-era-100-smart-speaker', sku: 'AUD-SNS-ERA100', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Sonos',
    description: 'Versatile smart speaker with rich stereo sound, voice control, and seamless multi-room listening.', price: 249, discountPrice: 219, stockQuantity: 19, rating: 4.6, reviewsCount: 51, photoIds: ['1545454675-3531b543be5d'],
    specifications: { Connectivity: 'Wi-Fi 6 / Bluetooth', Audio: 'Stereo pair capable', Voice: 'Voice control ready', Controls: 'Touch controls' },
  },
  {
    name: 'Audio-Technica ATH-M50xBT2 Headphones', slug: 'audio-technica-ath-m50xbt2', sku: 'AUD-AT-M50BT2', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Audio-Technica',
    description: 'Studio-inspired wireless headphones with accurate sound, foldable design, and reliable battery life.', price: 199, discountPrice: 169, stockQuantity: 24, rating: 4.7, reviewsCount: 72, photoIds: ['1487215078519-e21cc028cb29'],
    specifications: { Connectivity: 'Bluetooth 5.0', Battery: '50 hours', Drivers: '45mm large-aperture', Microphone: 'Beamforming mic' },
  },
  {
    name: 'Beats Studio Pro Wireless Headphones', slug: 'beats-studio-pro-wireless', sku: 'AUD-BEA-STUDIOPRO', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Beats',
    description: 'Stylish wireless headphones with immersive listening modes, clear calls, and comfortable everyday fit.', price: 349, discountPrice: 299, stockQuantity: 22, rating: 4.5, reviewsCount: 67, photoIds: ['1505740420928-5e560c06d30e'], isFlashSale: true,
    specifications: { Connectivity: 'Bluetooth Class 1', Battery: 'Up to 40 hours', Audio: 'Personalized Spatial Audio', Charging: 'USB-C Fast Fuel' },
  },
  {
    name: 'Logitech G Pro X 2 Lightspeed Headset', slug: 'logitech-g-pro-x-2-lightspeed-headset', sku: 'AUD-LOG-GPROX2', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Logitech',
    description: 'Wireless gaming headset with low-latency audio, a detachable microphone, and comfortable memory foam cushions.', price: 249, discountPrice: 219, stockQuantity: 13, rating: 4.7, reviewsCount: 46, photoIds: ['1484704849700-f032a568e944'], isBestSeller: true,
    specifications: { Connectivity: 'LIGHTSPEED Wireless', Battery: '50 hours', Drivers: '50mm Graphene', Microphone: 'Detachable 6mm' },
  },
  {
    name: 'Garmin Venu 3 GPS Smartwatch', slug: 'garmin-venu-3-gps-smartwatch', sku: 'WAT-GAR-VENU3', legacyCategorySlug: 'wearables', universalCategorySlug: 'smartwatches-bands', brand: 'Garmin',
    description: 'Health and fitness smartwatch with GPS, sleep coaching, heart-rate insights, and a bright AMOLED display.', price: 449, discountPrice: 399, stockQuantity: 16, rating: 4.8, reviewsCount: 59, photoIds: ['1523275335684-37898b6baf30'], isFeatured: true,
    specifications: { GPS: 'Multi-band GPS', Battery: 'Up to 14 days', Display: '1.4-inch AMOLED', Water: '5 ATM' },
  },
  {
    name: 'Fitbit Charge 6 Fitness Tracker', slug: 'fitbit-charge-6-fitness-tracker', sku: 'WAT-FIT-CHG6', legacyCategorySlug: 'wearables', universalCategorySlug: 'smartwatches-bands', brand: 'Fitbit',
    description: 'Slim activity tracker with continuous heart-rate monitoring, exercise modes, and smart notifications.', price: 159, discountPrice: 129, stockQuantity: 32, rating: 4.5, reviewsCount: 91, photoIds: ['1508685096489-7aacd43bd3b1'], isBestSeller: true,
    specifications: { Tracking: 'Heart rate and SpO2', Battery: 'Up to 7 days', GPS: 'Built-in GPS', Water: '50 meters' },
  },
  {
    name: 'Huawei Watch GT 5 Pro', slug: 'huawei-watch-gt-5-pro', sku: 'WAT-HUA-GT5PRO', legacyCategorySlug: 'wearables', universalCategorySlug: 'smartwatches-bands', brand: 'Huawei',
    description: 'Premium titanium smartwatch with advanced sports tracking, health monitoring, and a long-lasting battery.', price: 399, discountPrice: 349, stockQuantity: 13, rating: 4.7, reviewsCount: 36, photoIds: ['1434493789847-2f02dc6ca35d'],
    specifications: { Case: 'Titanium alloy', Battery: 'Up to 14 days', GPS: 'Dual-band GNSS', Water: '5 ATM' },
  },
  {
    name: 'Amazfit Balance Smartwatch', slug: 'amazfit-balance-smartwatch', sku: 'WAT-AMA-BALANCE', legacyCategorySlug: 'wearables', universalCategorySlug: 'smartwatches-bands', brand: 'Amazfit',
    description: 'Balanced everyday smartwatch with sleep guidance, GPS sports modes, and a lightweight comfortable body.', price: 229, discountPrice: 199, stockQuantity: 20, rating: 4.6, reviewsCount: 44, photoIds: ['1523275335684-37898b6baf30'],
    specifications: { Display: '1.5-inch AMOLED', Battery: 'Up to 14 days', GPS: 'Circular polarized GPS', Health: 'Heart rate and sleep tracking' },
  },
  {
    name: 'Samsung Galaxy Watch7 Bluetooth', slug: 'samsung-galaxy-watch7-bluetooth', sku: 'WAT-SAM-W7', legacyCategorySlug: 'wearables', universalCategorySlug: 'smartwatches-bands', brand: 'Samsung',
    description: 'Connected Android smartwatch with sleep coaching, fitness tracking, and a bright sapphire-inspired display.', price: 329, discountPrice: 279, stockQuantity: 18, rating: 4.7, reviewsCount: 52, photoIds: ['1508685096489-7aacd43bd3b1'], isNewArrival: true,
    specifications: { Processor: 'Exynos W1000', Display: '1.5-inch Super AMOLED', Battery: 'Up to 40 hours', Water: '5 ATM' },
  },
  {
    name: 'Xiaomi Smart Band 9', slug: 'xiaomi-smart-band-9', sku: 'WAT-XIA-BAND9', legacyCategorySlug: 'wearables', universalCategorySlug: 'smartwatches-bands', brand: 'Xiaomi',
    description: 'Affordable fitness band with a vivid display, all-day health monitoring, and a lightweight comfortable strap.', price: 69, discountPrice: 59, stockQuantity: 45, rating: 4.5, reviewsCount: 109, photoIds: ['1434493789847-2f02dc6ca35d'], isBestSeller: true, isFlashSale: true,
    specifications: { Display: '1.62-inch AMOLED', Battery: 'Up to 21 days', Water: '5 ATM', Tracking: '150+ sports modes' },
  },
  {
    name: 'DJI Air 3S Dual-Camera Drone', slug: 'dji-air-3s-dual-camera-drone', sku: 'DRN-DJI-AIR3S', legacyCategorySlug: 'drones', universalCategorySlug: 'cameras-photography', brand: 'DJI',
    description: 'Long-range camera drone with dual imaging, obstacle sensing, and stable 4K aerial footage for creators.', price: 1399, discountPrice: 1299, stockQuantity: 6, rating: 4.9, reviewsCount: 34, photoIds: ['1473968512647-3e447244af8f'], isFeatured: true, isBestSeller: true,
    specifications: { Camera: 'Dual wide and tele cameras', Video: '4K HDR', Flight: '45 minutes', Transmission: '20 km HD video' },
  },
  {
    name: 'GoPro HERO13 Black Action Camera', slug: 'gopro-hero13-black-action-camera', sku: 'CAM-GOP-H13', legacyCategorySlug: 'drones', universalCategorySlug: 'cameras-photography', brand: 'GoPro',
    description: 'Rugged action camera for travel and sports with high-resolution video, stabilization, and waterproof protection.', price: 499, discountPrice: 449, stockQuantity: 14, rating: 4.8, reviewsCount: 57, photoIds: ['1516035069371-29a1b244cc32'], isBestSeller: true,
    specifications: { Video: '5.3K60', Stabilization: 'HyperSmooth', Water: '10 meters', Screen: 'Front and rear displays' },
  },
  {
    name: 'Insta360 X4 8K 360 Camera', slug: 'insta360-x4-8k-360-camera', sku: 'CAM-INS-X4', legacyCategorySlug: 'drones', universalCategorySlug: 'cameras-photography', brand: 'Insta360',
    description: 'Creative 360 camera that captures everything around you in sharp 8K video with invisible selfie-stick support.', price: 599, discountPrice: 549, stockQuantity: 9, rating: 4.7, reviewsCount: 41, photoIds: ['1508614589041-895b88991e3e'], isFeatured: true,
    specifications: { Video: '8K 360 video', Stabilization: 'FlowState', Battery: 'Up to 135 minutes', Water: '10 meters' },
  },
  {
    name: 'Canon EOS R10 Mirrorless Camera Kit', slug: 'canon-eos-r10-mirrorless-camera-kit', sku: 'CAM-CAN-R10KIT', legacyCategorySlug: 'drones', universalCategorySlug: 'cameras-photography', brand: 'Canon',
    description: 'Versatile mirrorless camera kit with fast autofocus, crisp 4K video, and a compact body for everyday creators.', price: 999, discountPrice: 899, stockQuantity: 7, rating: 4.8, reviewsCount: 29, photoIds: ['1512790182412-b19e6d62bc39'],
    specifications: { Sensor: '24.2MP APS-C', Video: '4K 30p', Autofocus: 'Dual Pixel CMOS AF II', Lens: '18-45mm kit lens' },
  },
  {
    name: 'Sony Alpha a6700 Mirrorless Body', slug: 'sony-alpha-a6700-mirrorless-body', sku: 'CAM-SON-A6700', legacyCategorySlug: 'drones', universalCategorySlug: 'cameras-photography', brand: 'Sony',
    description: 'Compact interchangeable-lens camera with excellent autofocus, detailed stills, and cinematic 4K recording.', price: 1399, discountPrice: 1249, stockQuantity: 5, rating: 4.9, reviewsCount: 38, photoIds: ['1516035069371-29a1b244cc32'], isFeatured: true,
    specifications: { Sensor: '26MP APS-C', Video: '4K 120p', Autofocus: 'AI subject recognition', Stabilization: '5-axis optical' },
  },
  {
    name: 'Fujifilm X-S20 Creator Camera', slug: 'fujifilm-x-s20-creator-camera', sku: 'CAM-FUJ-XS20', legacyCategorySlug: 'drones', universalCategorySlug: 'cameras-photography', brand: 'Fujifilm',
    description: 'Creator-friendly mirrorless camera with beautiful color profiles, reliable stabilization, and a comfortable grip.', price: 1299, discountPrice: 1149, stockQuantity: 6, rating: 4.8, reviewsCount: 26, photoIds: ['1516035069371-29a1b244cc32'],
    specifications: { Sensor: '26.1MP APS-C', Video: '6.2K 30p', Stabilization: '7 stops IBIS', Display: '3-inch vari-angle' },
  },
  {
    name: 'Adidas Ultraboost 5 Running Shoes', slug: 'adidas-ultraboost-5-running-shoes', sku: 'FSH-ADI-UB5', legacyCategorySlug: 'fashion', universalCategorySlug: 'shoes-bags', brand: 'Adidas',
    description: 'Responsive daily running shoes with soft cushioning, breathable knit upper, and dependable road traction.', price: 180, discountPrice: 149, stockQuantity: 35, rating: 4.7, reviewsCount: 112, photoIds: ['1542291026-7eec264c27ff'], isBestSeller: true,
    specifications: { Type: 'Daily road running', Cushioning: 'Light BOOST', Upper: 'Breathable knit', Sizes: 'EU 39–46' },
  },
  {
    name: 'New Balance 990v6 Lifestyle Sneakers', slug: 'new-balance-990v6-lifestyle-sneakers', sku: 'FSH-NB-990V6', legacyCategorySlug: 'fashion', universalCategorySlug: 'shoes-bags', brand: 'New Balance',
    description: 'Classic made-for-comfort sneakers with premium materials and supportive cushioning for everyday wear.', price: 199, discountPrice: 179, stockQuantity: 22, rating: 4.8, reviewsCount: 84, photoIds: ['1608231387042-66d1773070a5'], isBestSeller: true,
    specifications: { Type: 'Lifestyle sneaker', Upper: 'Suede and mesh', Midsole: 'FuelCell foam', Sizes: 'EU 39–46' },
  },
  {
    name: "Levi's 501 Original Fit Jeans", slug: 'levis-501-original-fit-jeans', sku: 'FSH-LEV-501', legacyCategorySlug: 'fashion', universalCategorySlug: 'mens-fashion', brand: "Levi's",
    description: 'The original straight-fit denim with a button fly, timeless five-pocket design, and durable everyday fabric.', price: 89, discountPrice: 75, stockQuantity: 40, rating: 4.6, reviewsCount: 93, photoIds: ['1529139574466-a303027c1d8b'],
    specifications: { Fit: 'Original straight', Material: '100% cotton denim', Closure: 'Button fly', Sizes: '28–40 waist' },
  },
  {
    name: 'Uniqlo AIRism Cotton T-Shirt', slug: 'uniqlo-airism-cotton-t-shirt', sku: 'FSH-UNQ-AIRISM', legacyCategorySlug: 'fashion', universalCategorySlug: 'mens-fashion', brand: 'Uniqlo',
    description: 'Soft everyday T-shirt combining breathable AIRism comfort with a clean cotton look and relaxed silhouette.', price: 29, discountPrice: 24, stockQuantity: 65, rating: 4.5, reviewsCount: 141, photoIds: ['1521572163474-6864f9cf17ab'], isBestSeller: true, isFlashSale: true,
    specifications: { Fit: 'Relaxed fit', Material: 'Cotton blend AIRism', Care: 'Machine washable', Sizes: 'S–XXL' },
  },
  {
    name: 'The North Face 1996 Nuptse Jacket', slug: 'the-north-face-1996-nuptse-jacket', sku: 'FSH-TNF-NUPTSE', legacyCategorySlug: 'fashion', universalCategorySlug: 'mens-fashion', brand: 'The North Face',
    description: 'Iconic insulated jacket with warm down fill, durable ripstop fabric, and a packable everyday outdoor design.', price: 299, discountPrice: 269, stockQuantity: 18, rating: 4.8, reviewsCount: 57, photoIds: ['1496747611176-843222e1e57c'], isFeatured: true,
    specifications: { Insulation: '700-fill recycled down', Shell: 'Water-repellent ripstop', Hood: 'Packable hood', Sizes: 'S–XXL' },
  },
  {
    name: 'Puma Velocity Nitro 3 Trainers', slug: 'puma-velocity-nitro-3-trainers', sku: 'FSH-PUM-VN3', legacyCategorySlug: 'fashion', universalCategorySlug: 'shoes-bags', brand: 'Puma',
    description: 'Comfortable running trainers with responsive foam, secure heel support, and durable all-weather outsole grip.', price: 130, discountPrice: 109, stockQuantity: 29, rating: 4.6, reviewsCount: 63, photoIds: ['1608231387042-66d1773070a5'],
    specifications: { Type: 'Daily training', Cushioning: 'NITROFOAM', Upper: 'Engineered mesh', Sizes: 'EU 39–46' },
  },
  {
    name: 'Zara Linen Blend Summer Dress', slug: 'zara-linen-blend-summer-dress', sku: 'FSH-ZAR-LINEN', legacyCategorySlug: 'fashion', universalCategorySlug: 'womens-fashion', brand: 'Zara',
    description: 'Lightweight linen-blend dress with an easy summer silhouette for casual days, holidays, and warm evenings.', price: 79, discountPrice: 65, stockQuantity: 27, rating: 4.5, reviewsCount: 48, photoIds: ['1496747611176-843222e1e57c'], isNewArrival: true,
    specifications: { Fit: 'Relaxed fit', Material: 'Linen and viscose blend', Closure: 'Back zip', Sizes: 'XS–XL' },
  },
];

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: 'Apple MacBook Pro 16" M3 Max (36GB RAM, 1TB SSD)', slug: 'apple-macbook-pro-16-m3-max', sku: 'LAP-MBP-016', legacyCategorySlug: 'laptops', universalCategorySlug: 'laptops-ultrabooks', brand: 'Apple',
    description: 'The ultimate pro laptop. Powered by M3 Max with a 14-core CPU, 30-core GPU, Liquid Retina XDR display, and up to 22 hours of battery life.', price: 3499, discountPrice: 3299, stockQuantity: 15, lowStockThreshold: 3, rating: 4.9, reviewsCount: 128,
    imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1200&q=80', galleryUrls: gallery(['1517336714731-489689fd1ca8', '1611186871348-b1ce696e52c9', '1541807084-5c52b6b3adef', '1516321318423-f06f85e504b3', '1525547719571-a2d4ac8945e2']), isFeatured: true, isBestSeller: true, isFlashSale: false, isNewArrival: true,
    specifications: { Processor: 'Apple M3 Max 14-core', RAM: '36GB Unified Memory', Storage: '1TB NVMe SSD', Screen: '16.2-inch Liquid Retina XDR', Color: 'Space Black' },
  },
  {
    name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones', slug: 'sony-wh-1000xm5-wireless-headphones', sku: 'AUD-SNY-XM5', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'Sony',
    description: 'Industry-leading noise cancellation optimized by two processors and 8 microphones. Exceptional sound with 30-hour battery life.', price: 398, discountPrice: 349, stockQuantity: 28, lowStockThreshold: 5, rating: 4.8, reviewsCount: 95,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1505740420928-5e560c06d30e', '1546435770-a3e426bf472b', '1583394838336-acd977736f90', '1484704849700-f032a568e944']), isFeatured: true, isBestSeller: true, isFlashSale: true, isNewArrival: false,
    specifications: { Connectivity: 'Bluetooth 5.2 / 3.5mm Aux', 'Battery Life': '30 hours (ANC on)', Microphones: '8 Beamforming mics', Color: 'Silver / Platinum' },
  },
  {
    name: 'Samsung Galaxy S24 Ultra 5G AI Smartphone (512GB)', slug: 'samsung-galaxy-s24-ultra-512gb', sku: 'PHN-SMS-S24', legacyCategorySlug: 'smartphones', universalCategorySlug: 'smartphones', brand: 'Samsung',
    description: 'Galaxy AI is here. Titanium frame, 200MP camera with Quad Telephoto system, and Snapdragon 8 Gen 3 for Galaxy.', price: 1299, discountPrice: 1199, stockQuantity: 22, lowStockThreshold: 4, rating: 4.9, reviewsCount: 210,
    imageUrl: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1610945265064-0e34e5519bbf', '1592899677977-9c10ca588bbd', '1580910051074-3eb694886505', '1565849904461-04a58ad377e0']), isFeatured: true, isBestSeller: false, isFlashSale: true, isNewArrival: true,
    specifications: { Processor: 'Snapdragon 8 Gen 3', RAM: '12GB', Storage: '512GB', Camera: '200MP + 50MP + 12MP + 10MP', Display: '6.8-inch Dynamic AMOLED 2X 120Hz' },
  },
  {
    name: 'Apple Watch Ultra 2 GPS + Cellular Titanium Case', slug: 'apple-watch-ultra-2-titanium', sku: 'WAT-APL-ULT2', legacyCategorySlug: 'wearables', universalCategorySlug: 'smartwatches-bands', brand: 'Apple',
    description: 'The most rugged and capable Apple Watch. Engineered for endurance athletes, outdoor adventurers, and water sports enthusiasts.', price: 799, discountPrice: null, stockQuantity: 4, lowStockThreshold: 5, rating: 4.8, reviewsCount: 64,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1523275335684-37898b6baf30', '1508685096489-7aacd43bd3b1', '1434493789847-2f02dc6ca35d']), isFeatured: false, isBestSeller: false, isFlashSale: false, isNewArrival: true,
    specifications: { Case: '49mm Aerospace-grade Titanium', Display: '3000 nits Always-On Retina', 'Water Resistance': '100m / EN13319 dive rated' },
  },
  {
    name: 'DJI Mini 4 Pro Drone with RC 2 Controller & 4K HDR', slug: 'dji-mini-4-pro-drone-rc2', sku: 'DRN-DJI-M4P', legacyCategorySlug: 'drones', universalCategorySlug: 'drones', brand: 'DJI',
    description: 'Sub-249g ultra-lightweight mini drone with omnidirectional obstacle sensing, 4K/60fps HDR true vertical shooting, and 20km FHD transmission.', price: 959, discountPrice: 899, stockQuantity: 7, lowStockThreshold: 3, rating: 4.9, reviewsCount: 43,
    imageUrl: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1527977966376-1c8408f9f108', '1508614589041-895b88991e3e', '1473968512647-3e447244af8f']), isFeatured: true, isBestSeller: false, isFlashSale: false, isNewArrival: false,
    specifications: { Weight: '249g', 'Flight Time': '34 minutes', Video: '4K/60fps HDR True Vertical', Sensing: 'Omnidirectional Obstacle Avoidance' },
  },
  {
    name: 'Nike Air Zoom Alphafly NEXT% 2 Road Racing Shoes', slug: 'nike-air-zoom-alphafly-next-2', sku: 'FSH-NKE-ALP2', legacyCategorySlug: 'fashion', universalCategorySlug: 'shoes-bags', brand: 'Nike',
    description: 'Engineered for marathoners and competitive racers. Dual Zoom Air pods, full-length carbon fiber Flyplate, and ZoomX foam midsole.', price: 275, discountPrice: 245, stockQuantity: 19, lowStockThreshold: 4, rating: 4.7, reviewsCount: 88,
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1542291026-7eec264c27ff', '1608231387042-66d1773070a5', '1595950653106-6c9ebd614d3a']), isFeatured: false, isBestSeller: true, isFlashSale: true, isNewArrival: false,
    specifications: { Type: 'Marathon Road Racing', Cushioning: 'ZoomX Foam + Dual Air Pods', Plate: 'Full-length Carbon Fiber Flyplate' },
  },
  {
    name: 'Anker PowerLine III USB-C Fast Charging Cable (100W)', slug: 'anker-powerline-iii-usbc-cable', sku: 'RWD-ANK-015', legacyCategorySlug: 'smartphones', universalCategorySlug: 'mobile-phones-accessories', brand: 'Anker',
    description: 'Ultra-durable 100W USB-C PD fast charging cable. Redeemable for FREE with 100 Loyalty Points (under $20-$30 reward item)!', price: 18, discountPrice: 14.5, stockQuantity: 50, lowStockThreshold: 5, rating: 4.9, reviewsCount: 84,
    imageUrl: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1583863788434-e58a36330cf0', '1609592807908-1e434850fa91']), isFeatured: true, isBestSeller: true, isFlashSale: true, isNewArrival: true,
    specifications: { Output: '100W Power Delivery', 'Reward Program': '100 Points Free Item Eligible' },
  },
  {
    name: 'JBL GO 3 Portable Waterproof Bluetooth Speaker', slug: 'jbl-go-3-portable-bluetooth-speaker', sku: 'RWD-JBL-029', legacyCategorySlug: 'audio', universalCategorySlug: 'audio-headphones', brand: 'JBL',
    description: 'Rich JBL Pro Sound with IP67 waterproof rating. Eligible for 100 Points Free Exchange (under $30)!', price: 29, discountPrice: 24.99, stockQuantity: 35, lowStockThreshold: 5, rating: 4.9, reviewsCount: 140,
    imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1608043152269-423dbba4e7e1', '1545454675-3531b543be5d']), isFeatured: true, isBestSeller: true, isFlashSale: true, isNewArrival: true,
    specifications: { Waterproof: 'IP67 Rated', 'Reward Program': '100 Points Free Item Eligible' },
  },
  {
    name: 'Xiaomi Mi Dual-Mode Silent Wireless Mouse', slug: 'xiaomi-mi-wireless-silent-mouse', sku: 'RWD-XIA-022', legacyCategorySlug: 'laptops', universalCategorySlug: 'electronics-computers', brand: 'Xiaomi',
    description: 'Ergonomic Bluetooth & 2.4GHz wireless silent mouse. Eligible for 100 Loyalty Points Free Redemption!', price: 22, discountPrice: 19, stockQuantity: 40, lowStockThreshold: 5, rating: 4.8, reviewsCount: 62,
    imageUrl: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1527864550417-7fd91fc51a46', '1615663245857-ac93bb7c39e7']), isFeatured: false, isBestSeller: true, isFlashSale: true, isNewArrival: true,
    specifications: { Connectivity: 'Bluetooth + 2.4GHz USB', 'Reward Program': '100 Points Free Item Eligible' },
  },
  {
    name: 'MegaBasics Insulated Stainless Steel Travel Tumbler (750ml)', slug: 'megabasics-stainless-travel-tumbler', sku: 'RWD-MGB-019', legacyCategorySlug: 'laptops', universalCategorySlug: 'travel-accessories', brand: 'MegaBasics',
    description: 'Double-wall vacuum insulated tumbler keeping drinks icy cold for 24 hours. Free with 100 Loyalty Points!', price: 19.5, discountPrice: 16, stockQuantity: 60, lowStockThreshold: 5, rating: 4.7, reviewsCount: 51,
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80', galleryUrls: gallery(['1602143407151-7111542de6e8', '1517256064527-09c73fc73e38', '1577705998148-6da4f3963bc8']), isFeatured: false, isBestSeller: false, isFlashSale: true, isNewArrival: true,
    specifications: { Capacity: '750ml', Insulation: 'Double-wall vacuum', 'Reward Program': '100 Points Free Item Eligible' },
  },
  ...ADDITIONAL_SEED_PRODUCTS.map(additionalProduct),
];

export const DEFAULT_STORE_SETTINGS: Record<string, string> = {
  store_name: 'MegaCommerce Flagship Store',
  store_description: 'Premium Multi-Vendor Marketplace specializing in verified electronics, smartphones, acoustics, and smart lifestyle.',
  store_address: '#182 Preah Norodom Boulevard, Sangkat Tonle Bassac, Khan Chamkarmon, Phnom Penh 12301, Cambodia',
  business_email: 'Vothanarern@gmail.com',
  support_email: 'Vothanarern@gmail.com',
  contact_phone: '016 555 637',
  telegram_bot_username: 'TYUSHOP_Bot',
  telegram_support_contact: '@MegaCommerceSupport',
  website_url: 'http://localhost:3000',
  country: 'Cambodia',
  default_currency: 'USD',
  supported_languages: JSON.stringify({ en: 'English', km: 'Khmer' }),
  brand_color: '#4f46e5',
  receipt_footer_message: 'Thank you for choosing MegaCommerce Flagship. For returns or warranty claims, contact support@megacommerce.local within 7 days.',
  tax_id: 'KHM-VAT-9024881',
  return_policy_days: '7',
  shipping_policy: 'Free express shipping on all orders exceeding $50. Standard nationwide delivery within 24 to 48 hours.',
};

export const ENV_STORE_SETTINGS: Record<string, string> = {
  store_name: 'TYUSHOP',
  support_email: 'Vothanarern@gmail.com',
  support_phone: '016 555 637',
  store_address: 'Phnom Penh, Cambodia',
  mail_mailer: 'smtp',
  mail_host: 'smtp.resend.com',
  mail_port: '587',
  mail_username: 'resend',
  mail_encryption: 'tls',
  mail_from_address: 'no-reply@tyushop.blog',
  mail_from_name: 'TYUSHOP',
  telegram_mini_app_url: 'https://tyushop.blog/telegram-app',
  bakong_account_id: 'roeun_vathana1@bkrt',
  bakong_merchant_name: 'Tyushop',
  bakong_merchant_city: 'Phnom Penh',
  bakong_api_url: 'https://api-bakong.nbc.gov.kh',
};

export const SEED_BANNERS: SeedBanner[] = [
  { title: 'The Next-Gen Universal Marketplace', subtitle: 'Engineered with modern multi-vendor commerce architecture. Browse 26 universal departments, dynamic specifications, and multi-SKU variants powered by real-time inventory control.', badgeText: 'Universal Multi-Category Marketplace', imageUrl: '/api/v1/media/branding/Gemini_Generated_Image_1n7mgq1n7mgq1n7m.jpg', videoUrl: '/api/v1/media/branding/gemini_generated_video_4b7f1e53.mp4', linkUrl: '/products', buttonText: 'Explore Catalog', backgroundStyle: 'gradient-primary', placement: 'hero', sortOrder: 1 },
  { title: 'Cambodia Flagship Tech & Mobile Deals', subtitle: 'Official Apple, Sony, Samsung, DJI & tech accessories with nationwide express delivery and 0% fee Bakong KHQR checkout.', badgeText: 'Official Tech Flagship', imageUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80', linkUrl: '/products?category=electronics-computers', buttonText: 'Shop Electronics', backgroundStyle: 'gradient-purple', placement: 'hero', sortOrder: 2 },
  { title: "Men's & Women's Fashion Master Showcase", subtitle: 'Curated premium apparel, streetwear, athletic sportswear, and handcrafted traditional Khmer silk collections.', badgeText: 'Trending Collections', imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80', linkUrl: '/products?category=fashion-clothing', buttonText: 'Browse Fashion', backgroundStyle: 'gradient-emerald', placement: 'hero', sortOrder: 3 },
  { title: 'Nationwide Express Courier & Live GPS Tracking', subtitle: 'Order before 2 PM for same-day delivery across Phnom Penh. Real-time driver parcel tracking with verified delivery security.', badgeText: 'Fast Dispatch', imageUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80', linkUrl: '/about', buttonText: 'Learn About Delivery', backgroundStyle: 'gradient-amber', placement: 'hero', sortOrder: 4 },
];

export const SEEDER_NAMES = {
  commerce: 'Database\\Seeders\\CommerceAndTelegramSeeder',
  universal: 'Database\\Seeders\\UniversalCategorySeeder',
  banner: 'Database\\Seeders\\BannerSeeder',
} as const;
