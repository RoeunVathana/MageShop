const BRAND_DOMAINS: Record<string, string> = {
  acer: 'acer.com',
  adidas: 'adidas.com',
  amazfit: 'amazfit.com',
  anker: 'anker.com',
  apple: 'apple.com',
  asus: 'asus.com',
  beats: 'beatsbydre.com',
  bose: 'bose.com',
  canon: 'canon.com',
  dell: 'dell.com',
  dji: 'dji.com',
  fitbit: 'fitbit.com',
  fujifilm: 'fujifilm.com',
  garmin: 'garmin.com',
  google: 'google.com',
  gopro: 'gopro.com',
  honor: 'honor.com',
  huawei: 'huawei.com',
  jbl: 'jbl.com',
  lenovo: 'lenovo.com',
  logitech: 'logitech.com',
  marshall: 'marshall.com',
  microsoft: 'microsoft.com',
  motorola: 'motorola.com',
  nike: 'nike.com',
  oneplus: 'oneplus.com',
  oppo: 'oppo.com',
  philips: 'philips.com',
  puma: 'puma.com',
  razer: 'razer.com',
  samsung: 'samsung.com',
  sennheiser: 'sennheiser.com',
  sony: 'sony.com',
  sonos: 'sonos.com',
  uniqlo: 'uniqlo.com',
  xiaomi: 'mi.com',
  zara: 'zara.com',
}

const isPlaceholderLogo = (value: string) =>
  value.includes('images.unsplash.com') || value.includes('photo-1523381294911-8d3cead13475')

export const resolveBrandLogoUrl = (
  brandName: string,
  logoUrl?: string | null,
  website?: string | null,
) => {
  const storedLogo = logoUrl?.trim()
  if (storedLogo && !isPlaceholderLogo(storedLogo)) return storedLogo

  let domain = BRAND_DOMAINS[brandName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')]
  if (!domain && website) {
    try {
      domain = new URL(website).hostname.replace(/^www\./, '')
    } catch {
      // Use the normalized brand name below when the website value is invalid.
    }
  }
  if (!domain) {
    const normalizedName = brandName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')
    domain = normalizedName ? `${normalizedName}.com` : ''
  }

  return domain
    ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`
    : null
}
