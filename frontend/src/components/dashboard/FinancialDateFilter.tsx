import { CalendarDays, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useShopEngagement } from '@/context/ShopEngagementContext'

export type FinancialDate = string | undefined

interface FinancialDateFilterProps {
  value: FinancialDate
  onChange: (value: FinancialDate) => void
  loading?: boolean
}

const localDate = (offsetDays = 0): string => {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function FinancialDateFilter({ value, onChange, loading = false }: FinancialDateFilterProps) {
  const { t } = useShopEngagement()
  const today = localDate()
  const yesterday = localDate(-1)

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-card/80 p-3 shadow-sm dark:border-slate-800 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 rounded-xl bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">{t('Income & expense period', 'រយៈពេលចំណូល និងចំណាយ')}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t('Filter paid sales and recorded product/delivery costs by day.', 'ត្រងការលក់ដែលបានទូទាត់ និងថ្លៃទំនិញ/ដឹកជញ្ជូនតាមថ្ងៃ។')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={!value ? 'default' : 'outline'}
            onClick={() => onChange(undefined)}
            disabled={loading}
            className="h-9 rounded-lg text-xs font-semibold"
          >
            {t('All time', 'គ្រប់ពេល')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={value === today ? 'default' : 'outline'}
            onClick={() => onChange(today)}
            disabled={loading}
            className="h-9 rounded-lg text-xs font-semibold"
          >
            {t('Today', 'ថ្ងៃនេះ')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={value === yesterday ? 'default' : 'outline'}
            onClick={() => onChange(yesterday)}
            disabled={loading}
            className="h-9 rounded-lg text-xs font-semibold"
          >
            {t('Yesterday', 'ម្សិលមិញ')}
          </Button>
          <Input
            aria-label={t('Choose a date', 'ជ្រើសរើសថ្ងៃ')}
            type="date"
            value={value ?? ''}
            onChange={(event) => onChange(event.target.value || undefined)}
            disabled={loading}
            className="h-9 w-[150px] rounded-lg text-xs font-semibold"
          />
          {value && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onChange(undefined)}
              disabled={loading}
              className="h-9 gap-1 rounded-lg px-2 text-xs text-muted-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('Reset', 'កំណត់ឡើងវិញ')}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
