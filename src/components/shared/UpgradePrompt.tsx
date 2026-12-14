import { DS } from '@/lib/design-system'
import { PLAN_CONFIG, UPGRADE_PLUS_TO_PREMIUM_VND } from '@/types/plans'
import { usePlan } from '@/hooks/usePlan'
import type { PlanId } from '@/types/plans'
import { useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { useT, type MessageKey } from '@/i18n'
import { formatVND } from '@/utils/format'

// ─── Types ────────────────────────────────────────────────────────────────────

interface UpgradePromptProps {
  requiredPlan: Exclude<PlanId, 'FREE'>
  // Tùy chỉnh nội dung nếu muốn
  title?:       string
  description?: string
  // Layout: 'card' = hộp đứng riêng, 'inline' = nhỏ gọn nằm trong UI
  layout?:      'card' | 'inline'
}

// ─── Nội dung mặc định theo gói ───────────────────────────────────────────────

const DEFAULT_CONTENT: Record<Exclude<PlanId, 'FREE'>, { title: MessageKey; description: MessageKey }> = {
  PLUS: {
    title:       'upgrade.plusTitle',
    description: 'upgrade.plusDesc',
  },
  PREMIUM: {
    title:       'upgrade.premiumTitle',
    description: 'upgrade.premiumDesc',
  },
}

// ─── Component ────────────────────────────────────────────────────────────────

export const UpgradePrompt = ({
  requiredPlan,
  title,
  description,
  layout = 'card',
}: UpgradePromptProps) => {
  const navigate    = useNavigate()
  const t           = useT()
  const config      = PLAN_CONFIG[requiredPlan]
  const { plan: currentPlan } = usePlan()
  const content     = DEFAULT_CONTENT[requiredPlan]
  const isPremium   = requiredPlan === 'PREMIUM'

  const displayTitle       = title       ?? t(content.title)
  const displayDescription = description ?? t(content.description)

  // ── Layout inline: dùng trong navbar, tooltip nhỏ ──
  if (layout === 'inline') {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-surface-muted border border-surface-border">
        <Lock size={16} className="text-text-muted shrink-0" />
        <div className="flex-1 min-w-0">
          <p className={`${DS.label} truncate`}>{displayTitle}</p>
        </div>
        <button
          onClick={() => navigate('/pricing')}
          className={isPremium ? DS.btnPremium : DS.btnPrimary}
          style={{ padding: '4px 12px', fontSize: '12px' }}
        >
          {t('upgrade.short')}
        </button>
      </div>
    )
  }

  // ── Layout card: dùng trong trang, modal ──
  return (
    <div className={`${DS.card} flex flex-col items-center text-center gap-4`}>

      {/* Icon khóa */}
      <div className={`
        w-12 h-12 rounded-full flex items-center justify-center
        ${isPremium ? 'bg-amber-50' : 'bg-primary-50'}
      `}>
        <Lock
          size={22}
          className={isPremium ? 'text-amber-500' : 'text-primary-500'}
        />
      </div>

      {/* Nội dung */}
      <div className="flex flex-col gap-1">
        <h3 className={DS.heading3}>{displayTitle}</h3>
        <p className={DS.muted}>{displayDescription}</p>
      </div>

      {/* Giá */}
      {isPremium && (
        <div className="flex items-baseline gap-1">
          {/* Đã có Plus trọn đời → chỉ trả phần chênh lệch */}
          <span className="text-2xl font-bold tabular-nums text-text-primary">
            {formatVND(currentPlan === 'PLUS' ? UPGRADE_PLUS_TO_PREMIUM_VND : config.priceVnd)}
          </span>
          <span className={DS.muted}>{t('plan2.lifetime')}</span>
          {currentPlan === 'PLUS' && (
            <span className={`${DS.muted} text-xs`}>{t('plan2.upgradeNote')}</span>
          )}
        </div>
      )}

      {/* Nút hành động */}
      <button
        onClick={() => navigate('/pricing')}
        className={isPremium ? DS.btnPremium : DS.btnPrimary}
      >
        {isPremium ? t('upgrade.premiumCta') : t('upgrade.plusCta')}
      </button>

      {/* Link phụ */}
      <button
        onClick={() => navigate('/pricing')}
        className={`${DS.muted} text-xs hover:text-text-secondary underline underline-offset-2`}
      >
        {t('upgrade.compare')}
      </button>

    </div>
  )
}