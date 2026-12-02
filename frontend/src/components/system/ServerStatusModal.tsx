import { useEffect, useMemo, useState } from 'react'
import { Activity, Clock3, RefreshCw, Server, ShieldAlert } from 'lucide-react'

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
    : 'We’re refreshing TYUSHOP'
  const description = isSecurity
    ? isBlocked
      ? 'This request was blocked automatically after repeated rate-limit responses. Your account and data are safe.'
      : 'The security limit is protecting the service right now. Please wait a moment and try again.'
    : 'We’re applying a quick update or restarting the API. Your account and data are safe.'
  const statusLabel = isSecurity ? 'SECURITY CHECK' : 'LIVE UPDATE'

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="tyushop-server-status-title"
      className="fixed inset-0 z-[2147483647] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm sm:p-6"
    >
      <div className="relative w-full max-w-[30rem] overflow-hidden rounded-[2rem] border border-white/15 bg-[#071329] text-white shadow-[0_28px_90px_rgba(2,8,23,0.5)]">
        <div className={`absolute inset-x-0 top-0 h-1 ${isSecurity ? 'bg-gradient-to-r from-rose-400 via-orange-300 to-rose-500' : 'bg-gradient-to-r from-cyan-300 via-blue-500 to-indigo-400'}`} />
        <div className={`absolute -right-24 -top-28 h-64 w-64 rounded-full blur-3xl ${isSecurity ? 'bg-rose-500/20' : 'bg-blue-500/20'}`} />
        <div className="relative p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08] shadow-inner ${isSecurity ? 'text-rose-300' : 'text-cyan-300'}`}>
                <Icon className="h-7 w-7" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-[10px] font-black tracking-[0.18em] text-slate-400">
                  <span className={`h-2 w-2 rounded-full ${isSecurity ? 'bg-rose-400' : 'animate-pulse bg-cyan-300'}`} />
                  {statusLabel}
                </div>
                <p className="mt-1 text-sm font-bold text-slate-200">TYUSHOP platform</p>
              </div>
            </div>
            <Activity className="mt-1 h-5 w-5 text-slate-500" />
          </div>

          <div className="mt-8 text-center">
            <h2 id="tyushop-server-status-title" className="text-2xl font-black tracking-tight sm:text-[1.75rem]">
              {title}
            </h2>
            <p className="mx-auto mt-3 max-w-[20rem] text-sm leading-6 text-slate-300">
              {description}
            </p>
          </div>

          <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-sm backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-400">Service status</span>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${isSecurity ? 'bg-rose-400/10 text-rose-200' : 'bg-cyan-400/10 text-cyan-200'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${isSecurity ? 'bg-rose-300' : 'animate-pulse bg-cyan-300'}`} />
                {isSecurity ? 'Protected' : 'Updating'}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-800/80">
              <div className={`h-full w-2/3 animate-pulse rounded-full ${isSecurity ? 'bg-gradient-to-r from-rose-400 to-orange-300' : 'bg-gradient-to-r from-cyan-300 via-blue-400 to-indigo-400'}`} />
            </div>
            {isSecurity && (
              <div className="mt-4 flex items-start justify-between gap-4">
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
          <p className="mx-auto mt-2 max-w-sm text-center text-xs leading-5 text-slate-500">
            Automatic request replay is paused to protect unsaved changes.
          </p>

          <button
            type="button"
            disabled={retrying}
            onClick={() => {
              setRetrying(true)
              window.location.reload()
            }}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-blue-950/30 transition duration-200 hover:-translate-y-0.5 hover:from-cyan-300 hover:via-blue-400 hover:to-indigo-400 disabled:cursor-wait disabled:opacity-70"
          >
            <RefreshCw className={`h-4 w-4 ${retrying ? 'animate-spin' : ''}`} />
            {retrying ? 'Retrying…' : 'Retry now'}
          </button>
        </div>
      </div>
    </div>
  )
}
