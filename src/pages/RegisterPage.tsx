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
const makeRegisterSchema = (t: Translate) => z
    .object({
        firstName: z
            .string()
            .min(1, t('auth.validation.firstNameRequired'))
            .max(50, t('auth.validation.firstNameMax')),

        lastName: z.string().optional(),

        email: z
            .string()
            .min(1, t('auth.validation.emailRequired'))
            .email(t('auth.validation.emailInvalid')),

        password: z
            .string()
            .min(8, t('auth.validation.passwordMin'))
            .max(100, t('auth.validation.passwordMax')),

        confirmPassword: z
            .string()
            .min(1, t('auth.validation.confirmRequired')),
    })
    .refine(
        (data) => data.password === data.confirmPassword,
        {
            message: t('auth.validation.confirmMismatch'),
            path: ['confirmPassword'],
        }
    )

type RegisterFormData = z.infer<ReturnType<typeof makeRegisterSchema>>

// ─── Component ────────────────────────────────────────────────────────────────

const RegisterPage = () => {
    const navigate = useNavigate()
    const setAuth = useAuthStore(s => s.setAuth)
    const [serverError, setServerError] = useState<string | null>(null)
    const t = useT()
    const registerSchema = useMemo(() => makeRegisterSchema(t), [t])

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            firstName: '',
            lastName: '',
            email: '',
            password: '',
            confirmPassword: '',
        },
    })

    const onSubmit = async (data: RegisterFormData) => {
        setServerError(null)
        try {
            const response = await authService.register({
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                password: data.password,
            })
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
            setServerError(getErrorMessage(error, t('auth.register.failed')))
        }
    }

    return (
        <AuthLayout>
            <div className="flex flex-col gap-6">
                <Reveal>
                    <h1 className="text-3xl font-bold tracking-tight text-text-primary">{t('auth.register.title')}</h1>
                    <p className="mt-1.5 text-sm text-text-muted">
                        {t('auth.register.subtitleBefore')}{' '}
                        <strong className="text-text-secondary">{t('auth.register.subtitleFree')}</strong>{' '}
                        {t('auth.register.subtitleAfter')}
                    </p>
                </Reveal>

                {serverError && (
                    <div role="alert" className="rounded-2xl border border-danger-500 bg-danger-50 px-4 py-3 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95">
                        <p className="text-sm text-danger-600">{serverError}</p>
                    </div>
                )}

                <Reveal delay={100}>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
                        <div className="grid grid-cols-2 gap-3">
                            <Input
                                label={t('auth.register.firstName')}
                                autoComplete="given-name"
                                placeholder={t('auth.register.firstNamePh')}
                                error={errors.firstName?.message}
                                required
                                {...register('firstName')}
                            />
                            <Input
                                label={t('auth.register.lastName')}
                                autoComplete="family-name"
                                placeholder={t('auth.register.lastNamePh')}
                                error={errors.lastName?.message}
                                {...register('lastName')}
                            />
                        </div>
                        <Input
                            label={t('auth.email')}
                            type="email"
                            autoComplete="email"
                            placeholder={t('auth.emailPh')}
                            error={errors.email?.message}
                            required
                            {...register('email')}
                        />
                        {/* Hai ô mật khẩu có nút xem riêng để dễ đối chiếu */}
                        <PasswordInput
                            label={t('auth.password')}
                            autoComplete="new-password"
                            placeholder="••••••••"
                            helperText={t('auth.register.passwordHelper')}
                            error={errors.password?.message}
                            required
                            {...register('password')}
                        />
                        <PasswordInput
                            label={t('auth.register.confirmPassword')}
                            autoComplete="new-password"
                            placeholder="••••••••"
                            error={errors.confirmPassword?.message}
                            required
                            {...register('confirmPassword')}
                        />
                        <Button
                            type="submit"
                            variant="primary"
                            loading={isSubmitting}
                            className="w-full mt-2 min-h-11 active:scale-[0.98]"
                        >
                            {t('auth.register.submit')}
                        </Button>
                    </form>
                </Reveal>

                <Reveal delay={200}>
                    <SocialLoginButtons label={t('auth.register.social')} />
                </Reveal>

                <Reveal delay={300}>
                    <p className="text-center text-sm text-text-muted">
                        {t('auth.register.haveAccount')}{' '}
                        <Link to="/login" className="font-semibold text-primary-600 hover:underline">
                            {t('auth.register.login')}
                        </Link>
                    </p>
                </Reveal>
            </div>
        </AuthLayout>
    )
}

export default RegisterPage