import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  PackageSearch,
  ScanLine,
  Search,
  ShoppingCart,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useShopEngagement } from '@/context/ShopEngagementContext'
import { productService } from '@/services/product.service'
import type { Product } from '@/types/product.types'

interface ProductQrScannerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type BarcodeMatch = {
  rawValue?: string
}

type BarcodeDetectorLike = {
  detect: (source: HTMLVideoElement) => Promise<BarcodeMatch[]>
}

type BarcodeDetectorConstructor = new (options?: {
  formats?: string[]
}) => BarcodeDetectorLike

type BarcodeWindow = Window & typeof globalThis & {
  BarcodeDetector?: BarcodeDetectorConstructor
}

function getBarcodeDetector(): BarcodeDetectorConstructor | null {
  if (typeof window === 'undefined') return null
  return (window as BarcodeWindow).BarcodeDetector || null
}

function extractProductSlug(value: string): string | null {
  try {
    const parsed = new URL(value, window.location.origin)
    const match = parsed.pathname.match(/\/products\/([^/]+)/i)
    return match?.[1] || null
  } catch {
    return null
  }
}

function getSearchValues(value: string): string[] {
  const normalized = value.trim()
  if (!normalized) return []

  const values = [normalized]
  const prefixedCode = normalized.match(/^(?:sku|barcode|product)\s*[:#-]\s*(.+)$/i)?.[1]
  if (prefixedCode) values.unshift(prefixedCode.trim())

  return [...new Set(values.filter(Boolean))]
}

export function ProductQrScannerDialog({ open, onOpenChange }: ProductQrScannerDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scanTimerRef = useRef<number | null>(null)
  const scanInProgressRef = useRef(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [manualCode, setManualCode] = useState('')
  const [scannedCode, setScannedCode] = useState('')
  const [searching, setSearching] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [lookupError, setLookupError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { addToCart, formatPrice, t } = useShopEngagement()

  const stopCamera = () => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current)
      scanTimerRef.current = null
    }

    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null

    if (videoRef.current) {
      videoRef.current.pause()
      videoRef.current.srcObject = null
    }

    scanInProgressRef.current = false
    setCameraReady(false)
  }

  const lookupProduct = async (value: string) => {
    const normalized = value.trim()
    if (!normalized) return

    setScannedCode(normalized)
    setManualCode(normalized)
    setProducts([])
    setLookupError(null)
    setSearching(true)

    try {
      const productSlug = extractProductSlug(normalized)
      if (productSlug) {
        try {
          const product = await productService.getProduct(productSlug)
          setProducts([product])
          return
        } catch {
          // The URL may contain a product path that is not available anymore.
          // Continue with the SKU/text search below so old labels still work.
        }
      }

      const values = getSearchValues(normalized)
      const results: Product[] = []
      for (const search of values) {
        const response = await productService.getProducts(
          {
            search,
            page: 1,
            per_page: 8,
            view: 'full',
            status: 'active',
            sort_by: 'name',
            sort_direction: 'asc',
          },
          { public: true }
        )

        for (const product of response.data || []) {
          if (!results.some((item) => item.id === product.id)) results.push(product)
        }

        if (results.length >= 8) break
      }

      setProducts(results.slice(0, 8))
      if (!results.length) {
        setLookupError(
          t(
            'No active product matched this QR/barcode. Try scanning again or enter the SKU manually.',
            'រកមិនឃើញទំនិញសកម្មដែលត្រូវនឹង QR/បាកូដនេះទេ។ សូមស្កេនម្ដងទៀត ឬបញ្ចូល SKU ដោយដៃ។'
          )
        )
      }
    } catch (error) {
      console.error('Product QR/barcode lookup failed', error)
      setLookupError(
        t(
          'We could not check this code right now. Please try again.',
          'មិនអាចពិនិត្យកូដនេះបានទេ។ សូមសាកល្បងម្ដងទៀត។'
        )
      )
    } finally {
      setSearching(false)
    }
  }

  const startCamera = async () => {
    setCameraError(null)
    const Detector = getBarcodeDetector()

    if (!Detector) {
      setCameraError(
        t(
          'Camera scanning is not supported in this browser. Enter the SKU or barcode below instead.',
          'កម្មវិធីរុករកនេះមិនគាំទ្រការស្កេនតាមកាមេរ៉ាទេ។ សូមបញ្ចូល SKU ឬបាកូដខាងក្រោម។'
        )
      )
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        t(
          'This device does not provide camera access. Enter the SKU or barcode below instead.',
          'ឧបករណ៍នេះមិនអាចប្រើកាមេរ៉ាបានទេ។ សូមបញ្ចូល SKU ឬបាកូដខាងក្រោម។'
        )
      )
      return
    }

    try {
      let detector: BarcodeDetectorLike
      try {
        detector = new Detector({
          formats: [
            'qr_code',
            'ean_13',
            'ean_8',
            'upc_a',
            'upc_e',
            'code_128',
            'code_39',
            'code_93',
            'codabar',
            'itf',
          ],
        })
      } catch {
        detector = new Detector()
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })

      streamRef.current = stream
      const video = videoRef.current
      if (!video) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      video.srcObject = stream
      await video.play()
      setCameraReady(true)

      scanTimerRef.current = window.setInterval(async () => {
        if (scanInProgressRef.current || !videoRef.current || videoRef.current.readyState < 2) return
        scanInProgressRef.current = true

        try {
          const detections = await detector.detect(videoRef.current)
          const value = detections.find((item) => item.rawValue?.trim())?.rawValue?.trim()
          if (value) {
            stopCamera()
            await lookupProduct(value)
          }
        } catch (error) {
          console.debug('Barcode detection frame skipped', error)
        } finally {
          scanInProgressRef.current = false
        }
      }, 450)
    } catch (error) {
      console.error('Camera permission or startup failed', error)
      setCameraError(
        t(
          'Camera access was blocked. Allow camera permission in your browser, or enter the SKU/barcode below.',
          'ការប្រើកាមេរ៉ាត្រូវបានរារាំង។ សូមអនុញ្ញាតសិទ្ធិកាមេរ៉ា ឬបញ្ចូល SKU/បាកូដខាងក្រោម។'
        )
      )
    }
  }

  useEffect(() => {
    if (!open) {
      stopCamera()
      return
    }

    setManualCode('')
    setScannedCode('')
    setProducts([])
    setLookupError(null)
    void startCamera()

    return () => stopCamera()
  }, [open])

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) stopCamera()
    onOpenChange(nextOpen)
  }

  const handleManualLookup = (event: FormEvent) => {
    event.preventDefault()
    void lookupProduct(manualCode)
  }

  const handleAddToCart = (product: Product) => {
    const discounted = Number(product.discount_price || 0) > 0 && Number(product.discount_price) < Number(product.selling_price)
    const price = discounted ? Number(product.discount_price) : Number(product.selling_price)
    const brandName = product.brand || product.brand_record?.name || 'TYUSHOP'

    addToCart(
      {
        id: product.id,
        sku: product.sku,
        slug: product.slug || String(product.id),
        name: product.name,
        price,
        originalPrice: discounted ? Number(product.selling_price) : undefined,
        image: product.image_url || '',
        vendor: brandName,
      },
      1
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md gap-3 p-4 sm:p-5">
        <DialogHeader className="pr-8">
          <DialogTitle className="flex items-center gap-2 text-left text-lg">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ScanLine className="h-5 w-5" />
            </span>
            {t('Scan product price', 'ស្កេនតម្លៃទំនិញ')}
          </DialogTitle>
          <DialogDescription className="text-left">
            {t(
              'Point your camera at a product QR code or barcode to check the live TYUSHOP price and stock.',
              'ដាក់ទូរសព្ទទៅ QR ឬបាកូដទំនិញ ដើម្បីពិនិត្យតម្លៃ និងស្តុកផ្ទាល់របស់ TYUSHOP។'
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-primary/20 bg-slate-950 shadow-inner">
          <video
            ref={videoRef}
            muted
            playsInline
            className="h-full w-full object-cover"
            aria-label={t('Product scanner camera', 'កាមេរ៉ាស្កេនទំនិញ')}
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-40 w-64 rounded-2xl border-2 border-white/90 shadow-[0_0_0_999px_rgba(2,6,23,0.42)] sm:h-44 sm:w-72">
              <span className="absolute -left-0.5 -top-0.5 h-6 w-6 border-l-4 border-t-4 border-primary" />
              <span className="absolute -right-0.5 -top-0.5 h-6 w-6 border-r-4 border-t-4 border-primary" />
              <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 border-b-4 border-l-4 border-primary" />
              <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 border-b-4 border-r-4 border-primary" />
              <span className="absolute inset-x-4 top-1/2 h-0.5 -translate-y-1/2 animate-pulse bg-primary shadow-[0_0_12px_hsl(var(--primary))]" />
            </div>
          </div>
          {!cameraReady && !cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/80 px-6 text-center text-sm text-white">
              <Camera className="h-8 w-8 animate-pulse text-primary" />
              <span>{t('Starting camera…', 'កំពុងបើកកាមេរ៉ា…')}</span>
            </div>
          )}
          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/90 px-6 text-center text-sm text-white">
              <AlertCircle className="h-8 w-8 text-amber-300" />
              <span>{cameraError}</span>
            </div>
          )}
          {cameraReady && (
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              {t('Scanning live', 'កំពុងស្កេនផ្ទាល់')}
            </div>
          )}
        </div>

        <form onSubmit={handleManualLookup} className="flex gap-2">
          <Input
            value={manualCode}
            onChange={(event) => setManualCode(event.target.value)}
            placeholder={t('Enter SKU or barcode', 'បញ្ចូល SKU ឬបាកូដ')}
            className="h-10 min-w-0 rounded-xl"
            aria-label={t('SKU or barcode', 'SKU ឬបាកូដ')}
          />
          <Button type="submit" disabled={!manualCode.trim() || searching} className="h-10 shrink-0 rounded-xl px-3">
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span className="sr-only">{t('Find price', 'ស្វែងរកតម្លៃ')}</span>
          </Button>
        </form>

        {scannedCode && !searching && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{t('Scanned:', 'បានស្កេន៖')} {scannedCode}</span>
          </div>
        )}

        {lookupError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{lookupError}</span>
          </div>
        )}

        {products.length > 0 && (
          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {products.map((product) => {
              const discounted = Number(product.discount_price || 0) > 0 && Number(product.discount_price) < Number(product.selling_price)
              const price = discounted ? Number(product.discount_price) : Number(product.selling_price)
              const outOfStock = Number(product.stock_quantity || 0) <= 0

              return (
                <div key={product.id} className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-2.5">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">
                    {product.image_url ? (
                      <img src={product.image_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <PackageSearch className="m-4 h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/products/${product.slug || product.id}`}
                      onClick={() => handleClose(false)}
                      className="line-clamp-2 text-sm font-bold text-foreground hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                      <span className="font-black text-primary">{formatPrice(price)}</span>
                      {discounted && <span className="text-[11px] text-muted-foreground line-through">{formatPrice(product.selling_price)}</span>}
                      <span className={`text-[10px] font-semibold ${outOfStock ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {outOfStock ? t('Out of stock', 'អស់ស្តុក') : `${product.stock_quantity} ${t('in stock', 'ក្នុងស្តុក')}`}
                      </span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    disabled={outOfStock}
                    onClick={() => handleAddToCart(product)}
                    title={t('Add to cart', 'ដាក់ចូលកន្ត្រក')}
                    className="h-9 w-9 shrink-0 rounded-xl"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span className="sr-only">{t('Add to cart', 'ដាក់ចូលកន្ត្រក')}</span>
                  </Button>
                </div>
              )
            })}
          </div>
        )}

        <p className="text-center text-[11px] text-muted-foreground">
          {t('Works with QR, EAN, UPC, and SKU labels.', 'អាចប្រើជាមួយ QR, EAN, UPC និងស្លាក SKU។')}
        </p>
      </DialogContent>
    </Dialog>
  )
}
