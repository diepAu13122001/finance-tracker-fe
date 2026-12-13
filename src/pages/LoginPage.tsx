import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, Link } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { Input } from '@/components/shared/Input'
import { PasswordInput } from '@/components/shared/PasswordInput'  // 👈 THÊM
import { AuthLayout, Reveal } from '@/components/auth/AuthLayout'
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/stores/authStore'
import { getErrorMessage } from '@/utils/errorUtils'
import { useT, type Translate } from '@/i18n'

// ─── Validation Schema ────────────────────────────────────────────────────────

// Tạo theo ngôn ngữ hiện tại để câu báo lỗi đổi theo
const makeLoginSchema = (t: Translate) => z.object({
    email: z
        .string()
        .min(1, t('auth.validation.emailRequired'))
        .email(t('auth.validation.emailInvalid')),
    password: z
        .string()
        .min(1, t('auth.validation.passwordRequired'))
        .min(8, t('auth.validation.passwordMin')),
})

type LoginFormData = z.infer<ReturnType<typeof makeLoginSchema>>

// ─── Component ────────────────────────────────────────────────────────────────

const LoginPage = () => {
    const navigate = useNavigate()
    const setAuth = useAuthStore(s => s.setAuth)
    const [serverError, setServerError] = useState<string | null>(null)
    const t = useT()
    const loginSchema = useMemo(() => makeLoginSchema(t), [t])

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    })

    const onSubmit = async (data: LoginFormData) => {
        setServerError(null)
        try {
            const response = await authService.login(data)
            setAuth(
                {
                    email: response.email,
                    firstName: response.firstName,
                    planId: response.planId,
                },
                response.token,
                response.refreshToken ?? null
            )
            navigate('/')
        } catch (error) {
            setServerError(getErrorMessage(error, t('auth.login.failed')))
        }
    }

    return (
        <AuthLayout>
            <div className="flex flex-col gap-6">
                <Reveal>
                    <h1 className="text-3xl font-bold tracking-tight text-text-primary">{t('auth.login.title')}</h1>
                    <p className="mt-1.5 text-sm text-text-muted">{t('auth.login.subtitle')}</p>
                </Reveal>

                {serverError && (
                    <div role="alert" className="rounded-2xl border border-danger-500 bg-danger-50 px-4 py-3 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95">
                        <p className="text-sm text-danger-600">{serverError}</p>
                    </div>
                )}

                <Reveal delay={100}>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                        <Input
                            label={t('auth.email')}
                            type="email"
                            autoComplete="email"
                            placeholder={t('auth.emailPh')}
                            error={errors.email?.message}
                            {...register('email')}
                        />
                        <PasswordInput
                            label={t('auth.password')}
                            autoComplete="current-password"
                            placeholder="••••••••"
                            error={errors.password?.message}
                            {...register('password')}
                        />
                        <Button
                            type="submit"
                            variant="primary"
                            loading={isSubmitting}
                            className="w-full mt-2 min-h-11 active:scale-[0.98]"
                        >
                            {t('auth.login.submit')}
                        </Button>
                    </form>
                </Reveal>

                <Reveal delay={200}>
                    <SocialLoginButtons label={t('auth.login.social')} />
                </Reveal>

                <Reveal delay={300}>
                    <p className="text-center text-sm text-text-muted">
                        {t('auth.login.noAccount')}{' '}
                        <Link to="/register" className="font-semibold text-primary-600 hover:underline">
                            {t('auth.login.register')}
                        </Link>
                    </p>
                </Reveal>
            </div>
        </AuthLayout>
    )
}

export default LoginPage