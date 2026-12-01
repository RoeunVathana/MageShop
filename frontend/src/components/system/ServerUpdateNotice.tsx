import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, Server, X } from 'lucide-react'
import { useShopEngagement } from '@/context/ShopEngagementContext'

const CHECK_INTERVAL_MS = 60_000

const getMarkupSignature = (markup: string) => {
  let hash = 0
  for (let index = 0; index < markup.length; index += 1) {
    hash = (hash << 5) - hash + markup.charCodeAt(index)
    hash |= 0
  }
  return String(hash)
}

const fetchCurrentBuildSignature = async () => {
  const response = await fetch(`/index.html?server_update_check=${Date.now()}`, {
    cache: 'no-store',
    headers: { 'cache-control': 'no-cache' },
  })

  if (!response.ok) return null
  return getMarkupSignature(await response.text())
}

export function ServerUpdateNotice() {
  const { language } = useShopEngagement()
  const baselineSignature = useRef<string | null>(null)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const checkForUpdate = useCallback(async () => {
    try {
      const nextSignature = await fetchCurrentBuildSignature()
      if (!nextSignature) return

      if (!baselineSignature.current) {
        baselineSignature.current = nextSignature
        return
      }

      if (nextSignature !== baselineSignature.current) {
        setUpdateAvailable(true)
      }
    } catch {
      // A temporary network failure should not interrupt the shopping session.
    }
  }, [])

  useEffect(() => {
    void checkForUpdate()

    const intervalId = window.setInterval(() => {
      void checkForUpdate()
    }, CHECK_INTERVAL_MS)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') void checkForUpdate()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [checkForUpdate])

  if (!updateAvailable || dismissed) return null

  const isKhmer = language === 'KM'

  return (
    <div
      role="dialog"
      aria-live="assertive"
      aria-label={isKhmer ? 'ម៉ាស៊ីនមេបានអាប់ដេត' : 'Server updated'}
      className="fixed inset-x-4 top-4 z-[2147483600] mx-auto flex max-w-lg items-start gap-3 rounded-2xl border border-blue-200 bg-white/95 p-4 text-slate-900 shadow-2xl shadow-blue-950/20 backdrop-blur-xl dark:border-blue-800 dark:bg-slate-900/95 dark:text-white sm:inset-x-auto sm:right-6 sm:top-6"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300">
        <Server className="h-5 w-5" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">
          {isKhmer ? 'ម៉ាស៊ីនមេបានអាប់ដេត' : 'Server updated'}
        </p>
        <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
          {isKhmer
            ? 'មានកំណែថ្មី។ សូមផ្ទុកទំព័រឡើងវិញ ដើម្បីប្រើកំណែថ្មីបំផុត។'
            : 'A new version is available. Refresh to use the latest version.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {isKhmer ? 'ផ្ទុកឡើងវិញ' : 'Refresh now'}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={isKhmer ? 'បិទ' : 'Dismiss'}
        className="shrink-0 rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
