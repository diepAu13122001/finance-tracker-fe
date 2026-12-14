import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation } from '@tanstack/react-query'
import { DS } from '@/lib/design-system'
import { Button } from '@/components/shared/Button'
import { Input } from '@/components/shared/Input'
import { LinkedAccountsCard } from '@/components/settings/LinkedAccountsCard'
import { PasswordInput } from '@/components/shared/PasswordInput'  // 👈 THÊM
import { useAuthStore } from '@/stores/authStore'
import { usePlan } from '@/hooks/usePlan'
import { api } from '@/lib/api'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useProfile } from '@/hooks/useProfile'
import { aiService } from '@/services/aiService'
import { BrowserNotificationToggle } from '@/components/notifications/BrowserNotificationToggle'
import { User, Lock, CreditCard, Palette } from 'lucide-react'
import { ThemePicker } from '@/components/shared/ThemePicker'
import { SchemeSwitch } from '@/components/shared/SchemeSwitch'
import { LanguageSwitch } from '@/components/shared/LanguageSwitch'
import { useT, type Translate } from '@/i18n'
import { formatDateVI } from '@/utils/format'
import { DashboardLayoutEditor } from '@/components/settings/DashboardLayoutEditor'
import { notify, TOAST_MESSAGES } from '@/lib/toast'

type Tab = 'profile' | 'password' | 'subscription' | 'appearance'

// Schema tạo theo ngôn ngữ hiện tại để câu báo lỗi đổi theo
const makeProfileSchema = (t: Translate) => z.object({
    firstName: z.string().min(1, t('auth.validation.firstNameRequired')),
    lastName: z.string().optional(),
    monthStartDay: z.number()
        .int(t('profile.mustBeInt'))
        .min(1, t('profile.range'))
        .max(28, t('profile.range')),
})

// requireCurrent = false: tài khoản tạo bằng mạng xã hội, đặt mật khẩu lần đầu không cần mật khẩu cũ
const makePasswordSchema = (t: Translate, requireCurrent = true) => z.object({
    currentPassword: requireCurrent ? z.string().min(1, t('passwordForm.currentRequired')) : z.string().optional(),
    newPassword: z.string().min(8, t('passwordForm.newMin')),
    confirmPassword: z.string().min(1, t('passwordForm.confirmRequired')),
}).refine(
    d => d.newPassword === d.confirmPassword,
    { message: t('auth.validation.confirmMismatch'), path: ['confirmPassword'] }
)

type ProfileForm = z.infer<ReturnType<typeof makeProfileSchema>>
type PasswordForm = z.infer<ReturnType<typeof makePasswordSchema>>

// ─── SettingsPage ─────────────────────────────────────────────────────────────

const SettingsPage = () => {
    const [activeTab, setActiveTab] = useState<Tab>('profile')
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const setAuth = useAuthStore(s => s.setAuth)
    const user = useAuthStore(s => s.user)
    const { isPremium, isFree } = usePlan()
    const t = useT()
    const profileSchema = useMemo(() => makeProfileSchema(t), [t])
    const { data: profile } = useProfile()
    // Chỉ khi backend nói rõ chưa có mật khẩu mới bỏ ô mật khẩu hiện tại
    const settingFirstPassword = profile?.hasPassword === false
    const passwordSchema = useMemo(() => makePasswordSchema(t, !settingFirstPassword), [t, settingFirstPassword])
    const { data: aiUsage } = useQuery({ queryKey: ['ai-usage'], queryFn: aiService.getUsage, staleTime: 60 * 1000 })

    const profileForm = useForm<ProfileForm>({
        resolver: zodResolver(profileSchema),
        values: {
            firstName: profile?.firstName ?? '',
            lastName: profile?.lastName ?? '',
            monthStartDay: profile?.monthStartDay ?? 1,
        },
    })

    const updateProfileMutation = useMutation({
        mutationFn: (data: ProfileForm) => api.put('/api/users/me', data),
        onSuccess: (res) => {
            if (user) setAuth({ ...user, firstName: res.data.firstName }, localStorage.getItem('token')!)
            queryClient.invalidateQueries({ queryKey: ['user', 'profile'] })
            queryClient.invalidateQueries({ queryKey: ['categories'] })
            queryClient.invalidateQueries({ queryKey: ['transactions'] })
            notify.success(TOAST_MESSAGES.auth.profileUpdated)
        },
        onError: () => notify.error(t('profile.updateFailed')),
    })

    const passwordForm = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) })

    const changePasswordMutation = useMutation({
        mutationFn: (data: PasswordForm) => api.put('/api/users/me/password', {
            currentPassword: settingFirstPassword ? undefined : data.currentPassword,
            newPassword: data.newPassword,
        }),
        onSuccess: () => {
            passwordForm.reset()
            notify.success(TOAST_MESSAGES.auth.passwordChanged)
            queryClient.invalidateQueries({ queryKey: ['user'] })
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (err: any) => notify.error(err.response?.data?.message ?? t('passwordForm.failed')),
    })

    const TABS: { key: Tab; label: string; icon: typeof User }[] = [
        { key: 'profile', label: t('settings.tabs.profile'), icon: User },
        { key: 'password', label: t('settings.tabs.password'), icon: Lock },
        { key: 'subscription', label: t('settings.tabs.subscription'), icon: CreditCard },
        { key: 'appearance', label: t('settings.tabs.appearance'), icon: Palette },
    ]

    return (
        <div className="max-w-2xl mx-auto p-4 sm:p-6 flex flex-col gap-6">
            <div>
                <h1 className={DS.heading1}>{t('settings.title')}</h1>
                <p className={DS.muted}>{t('settings.subtitle')}</p>
            </div>

            <div role="tablist" aria-label={t('settings.tabsAria')} className="grid grid-cols-4 border-b border-surface-border sm:flex sm:gap-x-1">
                {TABS.map(tab => {
                    const Icon = tab.icon
                    return (
                        <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                            role="tab" aria-selected={activeTab === tab.key}
                            className={`flex flex-col items-center gap-1 px-1 py-2.5 text-xs sm:flex-row sm:gap-2 sm:px-4 sm:py-3 sm:text-sm font-medium border-b-2 -mb-px whitespace-nowrap transition-colors
                                ${activeTab === tab.key
                                    ? 'border-primary-500 text-primary-600'
                                    : 'border-transparent text-text-muted hover:text-text-primary'}`}>
                            <Icon size={16} />
                            {tab.label}
                        </button>
                    )
                })}
            </div>

            {/* ── Tab: Profile ── */}
            {activeTab === 'profile' && (
                <div className={DS.card}>
                    <h2 className={`${DS.heading2} mb-5`}>{t('profile.title')}</h2>
                    <form
                        onSubmit={profileForm.handleSubmit(d => updateProfileMutation.mutate(d))}
                        className="flex flex-col gap-4"
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <Input label={t('profile.firstName')} required
                                error={profileForm.formState.errors.firstName?.message}
                                {...profileForm.register('firstName')} />
                            <Input label={t('profile.lastName')}
                                error={profileForm.formState.errors.lastName?.message}
                                {...profileForm.register('lastName')} />
                        </div>

                        <Input label="Email" value={profile?.email ?? ''} disabled
                            helperText={t('profile.emailHelper')} />

                        <div className="flex flex-col gap-1.5">
                            <label className={DS.label}>
                                {t('profile.monthStart')}
                                <span className="text-danger-500 ml-0.5">*</span>
                            </label>
                            <select {...profileForm.register('monthStartDay', { valueAsNumber: true })}
                                className={DS.inputBase}
                            >
                                {Array.from({ length: 28 }, (_, i) => i + 1).map(day => (
                                    <option key={day} value={day}>
                                        {day === 1 ? t('profile.dayFirst') : t('profile.dayN', { n: day })}
                                    </option>
                                ))}
                            </select>
                            <p className={DS.muted}>
                                {t('profile.monthStartHelp')}
                            </p>
                        </div>

                        <Button type="submit" loading={updateProfileMutation.isPending} className="w-fit">
                            {t('profile.save')}
                        </Button>
                    </form>
                </div>
            )}

            {/* ── Tab: Password ── */}
            {activeTab === 'password' && (
                <>
                <div className={DS.card}>
                    <h2 className={`${DS.heading2} ${settingFirstPassword ? 'mb-1' : 'mb-5'}`}>
                        {settingFirstPassword ? t('oauth.setPasswordTitle') : t('passwordForm.title')}
                    </h2>
                    {settingFirstPassword && <p className={`${DS.muted} mb-5`}>{t('oauth.setPasswordDesc')}</p>}
                    <form
                        onSubmit={passwordForm.handleSubmit(d => changePasswordMutation.mutate(d))}
                        className="flex flex-col gap-4" noValidate
                    >
                        {/*
                         * 👇 SỬA: Tất cả 3 ô password dùng PasswordInput
                         * → User có thể kiểm tra từng ô trước khi submit
                         * → Đặc biệt hữu ích cho ô "Mật khẩu mới" và "Xác nhận"
                         */}
                        {!settingFirstPassword && (
                            <PasswordInput
                                label={t('passwordForm.current')}
                                placeholder="••••••••"
                                error={passwordForm.formState.errors.currentPassword?.message}
                                {...passwordForm.register('currentPassword')}
                            />
                        )}
                        <PasswordInput
                            label={t('passwordForm.new')}
                            placeholder="••••••••"
                            helperText={t('passwordForm.newHelper')}
                            error={passwordForm.formState.errors.newPassword?.message}
                            {...passwordForm.register('newPassword')}
                        />
                        <PasswordInput
                            label={t('passwordForm.confirm')}
                            placeholder="••••••••"
                            error={passwordForm.formState.errors.confirmPassword?.message}
                            {...passwordForm.register('confirmPassword')}
                        />
                        <Button type="submit" loading={changePasswordMutation.isPending} className="w-fit">
                            {settingFirstPassword ? t('oauth.setPasswordSubmit') : t('passwordForm.submit')}
                        </Button>
                    </form>
                </div>
                <LinkedAccountsCard />
                </>
            )}

            {/* ── Tab: Subscription ── */}
            {activeTab === 'subscription' && (
                <div className="flex flex-col gap-4">
                    <div className={DS.card}>
                        <h2 className={`${DS.heading2} mb-4`}>{t('planInfo.title')}</h2>
                        <div className="flex items-center justify-between py-3 border-b border-surface-border">
                            <span className={DS.label}>{t('planInfo.plan')}</span>
                            <span className={`font-semibold ${isPremium ? 'text-amber-600' : 'text-text-primary'}`}>
                                {isPremium ? 'Premium' : isFree ? t('planInfo.free') : 'Plus'}
                                {profile?.planSource === 'FAMILY' && <span className="text-text-muted font-normal"> · {t('family.planFromFamily')}</span>}
                                {profile?.lifetime && profile?.planSource !== 'FAMILY' && <span className="text-text-muted font-normal"> · {t('plan2.lifetime')}</span>}
                            </span>
                        </div>
                        <div className="flex items-center justify-between py-3 border-b border-surface-border">
                            <span className={DS.label}>AI</span>
                            <span className={DS.body}>
                                {aiUsage ? (aiUsage.limit > 0 ? t('plan2.aiUsage', { used: aiUsage.used, limit: aiUsage.limit }) : t('plan2.aiNone')) : '—'}
                            </span>
                        </div>
                        <div className="flex items-center justify-between py-3 border-b border-surface-border">
                            <span className={DS.label}>{t('planInfo.status')}</span>
                            <span className="text-success-600 font-medium text-sm">{t('planInfo.active')}</span>
                        </div>
                        {profile?.expiresAt && !profile?.lifetime && (
                            <div className="flex items-center justify-between py-3 border-b border-surface-border">
                                <span className={DS.label}>{t('planInfo.expires')}</span>
                                <span className={DS.body}>{formatDateVI(profile.expiresAt)}</span>
                            </div>
                        )}
                        {!isPremium && (
                            <div className="mt-4 flex flex-wrap gap-2">
                                <Button variant="premium" onClick={() => navigate('/pricing')}>
                                    {isFree ? t('planInfo.upgradePlus') : t('planInfo.upgradePremium')}
                                </Button>
                                <Button variant="ghost" className="border border-surface-border" onClick={() => navigate('/family')}>
                                    {t('family.join')}
                                </Button>
                            </div>
                        )}
                    </div>
                    <div className={DS.card}><BrowserNotificationToggle /></div>
                </div>
            )}

            {/* ── Tab: Giao diện ── */}
            {activeTab === 'appearance' && (
                <div className={`${DS.card} flex flex-col gap-6`}>
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h2 className={DS.heading2}>{t('settings.appearance.darkTitle')}</h2>
                            <p className={DS.muted}>{t('settings.appearance.darkDesc')}</p>
                        </div>
                        <SchemeSwitch />
                    </div>
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h2 className={DS.heading2}>{t('settings.appearance.languageTitle')}</h2>
                            <p className={DS.muted}>{t('settings.appearance.languageDesc')}</p>
                        </div>
                        <LanguageSwitch />
                    </div>
                    <div className="flex flex-col gap-3">
                        <div>
                            <h2 className={DS.heading2}>{t('settings.appearance.paletteTitle')}</h2>
                            <p className={DS.muted}>{t('settings.appearance.paletteDesc')}</p>
                        </div>
                        <ThemePicker />
                    </div>
                    <div className="flex flex-col gap-3">
                        <div>
                            <h2 className={DS.heading2}>{t('settings.appearance.homeTitle')}</h2>
                            <p className={DS.muted}>{t('settings.appearance.homeDesc')}</p>
                        </div>
                        <DashboardLayoutEditor />
                    </div>
                </div>
            )}

        </div>
    )
}

export default SettingsPage