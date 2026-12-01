import { useEffect, useMemo, useState } from 'react'
import { Clock3, RefreshCw, Server, ShieldAlert } from 'lucide-react'

const SERVER_STATUS_EVENT = 'tyushop:server-status'

type ServerStatusDetail = {
  kind: 'security' | 'maintenance'
  blocked?: boolean
  message?: string
  reason?: string
  retryAfter?: number
  blockedUntil?: string
  requestId?: string
  status?: number
}

const humanizeReason = (reason?: string) => {
  if (!reason) return 'Temporary protection is active.'
  const knownReasons: Record<string, string> = {
    repeated_rate_limits: 'Repeated rate-limit responses.',
    repeated_login_failures: 'Repeated failed login attempts.',
    rate_limit_exceeded: 'Rate limit exceeded.',
    login_cooldown: 'Login cooldown active.',
  }
  if (knownReasons[reason]) return knownReasons[reason]
  return reason.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) + '.'
}

const formatRemaining = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return remainingSeconds ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`
}

const formatBlockedUntil = (value?: string) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
}

export function ServerStatusModal() {
  const [status, setStatus] = useState<ServerStatusDetail | null>(null)
  const [remaining, setRemaining] = useState(0)
  const [retrying, setRetrying] = useState(false)

  useEffect(() => {
    const handleStatus = (event: Event) => {
      const detail = (event as CustomEvent<ServerStatusDetail>).detail
      if (!detail) return
      setStatus(detail)
      setRetrying(false)
    }

    window.addEventListener(SERVER_STATUS_EVENT, handleStatus)
    return () => window.removeEventListener(SERVER_STATUS_EVENT, handleStatus)
  }, [])

  useEffect(() => {
    if (!status) return

    const getRemaining = () => {
      const until = status.blockedUntil ? new Date(status.blockedUntil).getTime() : 0
      if (until > Date.now()) return Math.max(0, Math.ceil((until - Date.now()) / 1000))
      return Math.max(0, Number(status.retryAfter || 0))
    }

    setRemaining(getRemaining())
    const intervalId = window.setInterval(() => {
      setRemaining(getRemaining())
    }, 1000)

    return () => window.clearInterval(intervalId)
  }, [status])

  const blockedUntil = useMemo(() => formatBlockedUntil(status?.blockedUntil), [status?.blockedUntil])
  if (!status) return null

  const isSecurity = status.kind === 'security'
  const isBlocked = Boolean(status.blocked)
  const Icon = isSecurity ? ShieldAlert : Server
  const title = isSecurity
    ? isBlocked ? 'Suspicious traffic blocked' : 'Request temporarily limited'
    : 'Server is busy updating'
  const description = isSecurity
    ? isBlocked
      ? 'This request was blocked automatically after repeated rate-limit responses. Your account and data are safe.'
      : 'The security limit is protecting the service right now. Please wait a moment and try again.'
    : 'We are applying an update or restarting the API. Your data is safe. Please wait a moment.'

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="tyushop-server-status-title"
      className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-md overflow-hidden rounded-[1.75rem] border border-white/10 bg-slate-950 text-white shadow-2xl shadow-black/40">
        <div className={`h-1.5 w-full ${isSecurity ? 'bg-gradient-to-r from-rose-500 via-orange-400 to-rose-500' : 'bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500'}`} />
        <div className="p-6 sm:p-8">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white/95 text-slate-900 shadow-lg shadow-black/20">
            <Icon className={`h-10 w-10 ${isSecurity ? 'text-rose-500' : 'text-blue-500'}`} />
          </div>

          <div className="mt-6 text-center">
            <h2 id="tyushop-server-status-title" className="text-xl font-black tracking-tight sm:text-2xl">
              {title}
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-300">
              {description}
            </p>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-sm">
            {isSecurity && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-400">Reason</span>
                <span className="text-right font-semibold text-rose-200">{humanizeReason(status.reason)}</span>
              </div>
            )}
            {blockedUntil && (
              <div className="mt-3 flex items-start justify-between gap-4">
                <span className="text-slate-400">Blocked until</span>
                <span className="text-right font-semibold text-slate-100">{blockedUntil}</span>
              </div>
            )}
            {status.requestId && (
              <div className={`${isSecurity || blockedUntil ? 'mt-3' : ''} flex items-start justify-between gap-4`}>
                <span className="text-slate-400">Request ID</span>
                <span className="max-w-[12rem] break-all text-right font-mono text-xs text-slate-200">{status.requestId}</span>
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-cyan-200">
            <Clock3 className="h-4 w-4" />
            {remaining > 0 ? `Please retry in ${formatRemaining(remaining)}.` : 'Retry when the service is available.'}
          </div>
          <p className="mt-2 text-center text-xs text-slate-500">
            Automatic request replay is paused to protect unsaved changes.
          </p>

          <button
            type="button"
            disabled={retrying}
            onClick={() => {
              setRetrying(true)
              window.location.reload()
            }}
            className="mx-auto mt-6 flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-black text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:cursor-wait disabled:opacity-70"
          >
            <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
            {retrying ? 'Retrying…' : 'Retry now'}
          </button>
        </div>
      </div>
    </div>
  )
}
