import { useState } from 'react'
import { Copy, Crown, LogOut, RefreshCw, Trash2, UserMinus, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { Skeleton } from '@/components/shared/Skeleton'
import {
    useCreateFamily, useDissolveFamily, useFamily, useJoinFamily, useLeaveFamily,
    useRegenerateCode, useRemoveMember, useRenameFamily,
} from '@/hooks/useFamily'
import { usePlan } from '@/hooks/usePlan'
import { useProfile } from '@/hooks/useProfile'
import { notify } from '@/lib/toast'
import { formatDateVI } from '@/utils/format'
import type { Family, FamilyMember } from '@/types/family'
import { useT } from '@/i18n'

/** Nút cần bấm hai lần để xác nhận (tự hủy sau 3 giây) */
const ConfirmButton = ({ label, confirmLabel, onConfirm, icon, loading }: {
    label: string; confirmLabel: string; onConfirm: () => void; icon: React.ReactNode; loading?: boolean
}) => {
    const [armed, setArmed] = useState(false)
    return (
        <button type="button" disabled={loading}
            onClick={() => { if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return } onConfirm() }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-colors disabled:opacity-50
                ${armed ? 'bg-danger-500 text-white' : 'border border-surface-border text-danger-600 hover:bg-danger-50'}`}>
            {icon} {armed ? confirmLabel : label}
        </button>
    )
}

const NoFamily = () => {
    const t = useT()
    const { isPremium } = usePlan()
    const { data: profile } = useProfile()
    // Tạo gia đình cần Premium TỰ MUA (Premium nhờ gia đình khác không đủ)
    const ownsPremium = (profile?.ownPlanId ?? (isPremium ? 'PREMIUM' : 'FREE')) === 'PREMIUM'
    const [name, setName] = useState('')
    const [code, setCode] = useState('')
    const create = useCreateFamily(t('family.created'))
    const join = useJoinFamily(t('family.joined'))

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <form className={`${DS.card} flex flex-col gap-3`} onSubmit={e => { e.preventDefault(); if (name.trim()) create.mutate(name.trim()) }}>
                <h2 className={DS.heading3}>{t('family.create')}</h2>
                <p className={DS.muted}>{t('family.createDesc')}</p>
                <input value={name} onChange={e => setName(e.target.value)} maxLength={80} placeholder={t('family.namePh')}
                    aria-label={t('family.namePh')} className={DS.inputBase} disabled={!ownsPremium} />
                {ownsPremium ? (
                    <Button type="submit" disabled={!name.trim()} loading={create.isPending}>{t('family.create')}</Button>
                ) : (
                    <Link to="/pricing" className={`${DS.btnPremium} w-full`}>{t('family.needPremium')}</Link>
                )}
            </form>
            <form className={`${DS.card} flex flex-col gap-3`} onSubmit={e => { e.preventDefault(); if (code.trim()) join.mutate(code.trim()) }}>
                <h2 className={DS.heading3}>{t('family.join')}</h2>
                <p className={DS.muted}>{t('family.joinDesc')}</p>
                <input value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={12} placeholder={t('family.codePh')}
                    aria-label={t('family.codePh')} autoCapitalize="characters" spellCheck={false}
                    className={`${DS.inputBase} font-mono tracking-widest`} />
                <Button type="submit" disabled={code.trim().length < 6} loading={join.isPending}>{t('family.joinButton')}</Button>
            </form>
        </div>
    )
}

const MemberRow = ({ m, canRemove }: { m: FamilyMember; canRemove: boolean }) => {
    const t = useT()
    const remove = useRemoveMember(t('family.removed'))
    return (
        <li className="flex items-center gap-3 px-4 py-3">
            <span className="grid place-items-center w-9 h-9 rounded-full bg-primary-50 text-primary-700 font-bold shrink-0" aria-hidden>
                {m.displayName.charAt(0).toUpperCase()}
            </span>
            <div className="flex-1 min-w-0">
                <p className="font-semibold text-text-primary truncate">
                    {m.displayName}{m.me && <span className="text-text-muted font-normal"> · {t('family.you')}</span>}
                </p>
                <p className="text-xs text-text-muted truncate">{m.email} · {formatDateVI(m.joinedAt)}</p>
            </div>
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full shrink-0 ${m.role === 'OWNER' ? 'bg-accent text-accent-on' : 'bg-surface-muted text-text-secondary'}`}>
                {m.role === 'OWNER' && <Crown size={11} aria-hidden />} {m.role === 'OWNER' ? t('family.owner') : t('family.member')}
            </span>
            {canRemove && m.role !== 'OWNER' && (
                <ConfirmButton label={t('family.remove')} confirmLabel={t('family.removeConfirm', { name: m.displayName })}
                    onConfirm={() => remove.mutate(m.userId)} icon={<UserMinus size={14} />} loading={remove.isPending} />
            )}
        </li>
    )
}

const FamilyView = ({ family }: { family: Family }) => {
    const t = useT()
    const isOwner = family.myRole === 'OWNER'
    const [name, setName] = useState(family.name)
    const rename = useRenameFamily(t('family.renamed'))
    const regen = useRegenerateCode(t('family.regenerateDone'))
    const leave = useLeaveFamily(t('family.left'))
    const dissolve = useDissolveFamily(t('family.dissolved'))

    const copy = async () => {
        if (!family.inviteCode) return
        try { await navigator.clipboard.writeText(family.inviteCode); notify.success(t('family.copied')) } catch { /* trình duyệt chặn clipboard */ }
    }

    return (
        <div className="flex flex-col gap-3">
            {!family.ownerPremiumActive && (
                <p className="px-4 py-3 rounded-2xl bg-danger-50 border border-danger-200 text-sm text-danger-700">{t('family.ownerLapsed')}</p>
            )}

            <div className={`${DS.card} flex flex-col gap-3`}>
                {isOwner ? (
                    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (name.trim() && name.trim() !== family.name) rename.mutate(name.trim()) }}>
                        <input value={name} onChange={e => setName(e.target.value)} maxLength={80} aria-label={t('family.rename')}
                            className={`${DS.inputBase} min-w-0 font-semibold`} />
                        <Button type="submit" variant="ghost" className="border border-surface-border shrink-0" loading={rename.isPending}>{t('family.save')}</Button>
                    </form>
                ) : (
                    <h2 className={DS.heading2}>{family.name}</h2>
                )}
                <p className={DS.muted}>{t('family.privacyNote')}</p>
            </div>

            {isOwner && family.inviteCode && (
                <div className="bg-accent text-accent-on rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1">
                        <p className="text-sm font-medium opacity-80">{t('family.inviteCode')}</p>
                        <p className="text-3xl font-bold font-mono tracking-[0.2em] mt-1 select-all">{family.inviteCode}</p>
                        {family.members.length >= family.maxMembers && <p className="text-xs mt-1">{t('family.full', { max: family.maxMembers })}</p>}
                    </div>
                    <div className="flex gap-2">
                        <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface text-text-primary text-sm font-medium">
                            <Copy size={14} /> {t('family.copy')}
                        </button>
                        <button type="button" onClick={() => regen.mutate(undefined)} disabled={regen.isPending}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-current text-sm font-medium disabled:opacity-50">
                            <RefreshCw size={14} /> {t('family.regenerate')}
                        </button>
                    </div>
                </div>
            )}

            <section className="bg-surface rounded-3xl border border-surface-border overflow-hidden" aria-label={t('family.members', { n: family.members.length, max: family.maxMembers })}>
                <h2 className={`${DS.heading3} px-4 pt-4 pb-2 flex items-center gap-2`}>
                    <Users size={16} aria-hidden /> {t('family.members', { n: family.members.length, max: family.maxMembers })}
                </h2>
                <ul className="divide-y divide-surface-border">
                    {family.members.map(m => <MemberRow key={m.userId} m={m} canRemove={isOwner} />)}
                </ul>
            </section>

            <div className="flex justify-end">
                {isOwner ? (
                    <ConfirmButton label={t('family.dissolve')} confirmLabel={t('family.dissolveConfirm')}
                        onConfirm={() => dissolve.mutate(undefined)} icon={<Trash2 size={14} />} loading={dissolve.isPending} />
                ) : (
                    <ConfirmButton label={t('family.leave')} confirmLabel={t('family.leaveConfirm')}
                        onConfirm={() => leave.mutate(undefined)} icon={<LogOut size={14} />} loading={leave.isPending} />
                )}
            </div>
        </div>
    )
}

const FamilyPage = () => {
    const t = useT()
    const { data: family, isLoading } = useFamily()
    return (
        <div className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-5">
            <div className={animations.fadeInUp}>
                <h1 className={DS.heading1}>{t('family.title')}</h1>
                <p className={DS.muted}>{t('family.subtitle')}</p>
            </div>
            {isLoading && <Skeleton className="h-48 rounded-3xl" />}
            {!isLoading && !family && <NoFamily />}
            {!isLoading && family && <FamilyView family={family} />}
        </div>
    )
}

export default FamilyPage
