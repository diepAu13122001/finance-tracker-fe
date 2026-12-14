import { useEffect, useId, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { DS } from '@/lib/design-system'
import { animations } from '@/lib/animations'
import { useT } from '@/i18n'

interface ModalProps {
    open: boolean
    title: string
    onClose: () => void
    children: ReactNode
    /** max-w-sm | max-w-md | max-w-lg | max-w-2xl */
    width?: string
}

/** Khung hộp thoại dùng chung: nền mờ, Esc để đóng, bấm ra ngoài để đóng. */
export const Modal = ({ open, title, onClose, children, width = 'sm:max-w-md' }: ModalProps) => {
    const t = useT()
    const titleId = useId()

    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, onClose])

    if (!open) return null

    return (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4"
            onClick={e => { if (e.target === e.currentTarget) onClose() }}>
            <div role="dialog" aria-modal="true" aria-labelledby={titleId}
                className={`bg-surface border border-surface-border rounded-t-3xl sm:rounded-3xl p-5 md:p-6 w-full ${width} max-h-[92vh] overflow-y-auto ${animations.slideInBottom}`}>
                <div className="flex items-center justify-between gap-3 mb-4">
                    <h2 id={titleId} className={DS.heading2}>{title}</h2>
                    <button type="button" onClick={onClose} aria-label={t('ui.close')}
                        className="p-1.5 rounded-lg hover:bg-surface-muted text-text-muted shrink-0">
                        <X size={18} />
                    </button>
                </div>
                {children}
            </div>
        </div>
    )
}
