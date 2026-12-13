import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ImagePlus, Loader2, Mic, MicOff, SendHorizontal, Sparkles, X } from 'lucide-react'
import { aiService, RECEIPT_MAX_BYTES, type AIParseResult } from '@/services/aiService'
import { usePlan } from '@/hooks/usePlan'
import { intlLocale, useLocale, useT } from '@/i18n'

// Ô nhập nhanh ở trang chủ: gõ, nói (Web Speech API) hoặc gửi ảnh hóa đơn → AI đọc ra giao dịch
// → mở form "Thêm giao dịch" đã điền sẵn để người dùng kiểm tra rồi lưu (AI có thể đọc sai).

// Web Speech API chưa có trong lib DOM của TypeScript → khai báo phần dùng tới
interface SpeechRecognitionLike {
    lang: string
    interimResults: boolean
    continuous: boolean
    onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
    onerror: ((e: { error: string }) => void) | null
    onend: (() => void) | null
    start: () => void
    stop: () => void
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike

const getSpeechRecognition = (): SpeechRecognitionCtor | undefined => {
    const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor }
    return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

const COOLDOWN_MS = 3000

const iconBtn = `grid h-10 w-10 shrink-0 place-items-center rounded-full text-text-secondary transition
    hover:bg-surface-muted hover:text-text-primary active:scale-95 disabled:opacity-40 disabled:pointer-events-none
    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500`

interface AIQuickEntryProps {
    onParsed: (result: AIParseResult) => void
}

export const AIQuickEntry = ({ onParsed }: AIQuickEntryProps) => {
    const { isPlus } = usePlan()
    const t = useT()
    const locale = useLocale(s => s.locale)
    const [text, setText] = useState('')
    const [image, setImage] = useState<File | null>(null)
    const [preview, setPreview] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [cooldown, setCooldown] = useState(false)
    const [listening, setListening] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
    const fileRef = useRef<HTMLInputElement>(null)
    const speechSupported = typeof window !== 'undefined' && !!getSpeechRecognition()

    // Thu hồi URL ảnh xem trước để không rò bộ nhớ
    useEffect(() => {
        if (!image) { setPreview(null); return }
        const url = URL.createObjectURL(image)
        setPreview(url)
        return () => URL.revokeObjectURL(url)
    }, [image])

    useEffect(() => () => recognitionRef.current?.stop(), [])

    if (!isPlus) return null

    const toggleVoice = () => {
        if (listening) { recognitionRef.current?.stop(); return }
        const Ctor = getSpeechRecognition()
        if (!Ctor) return
        const rec = new Ctor()
        rec.lang = intlLocale(locale) // nhận giọng theo ngôn ngữ đang chọn
        rec.interimResults = true
        rec.continuous = false
        rec.onresult = e => {
            setText(Array.from(e.results).map(r => r[0]?.transcript ?? '').join(' '))
        }
        rec.onerror = e => {
            setError(e.error === 'not-allowed'
                ? t('quickEntry.micDenied')
                : t('quickEntry.notHeard'))
        }
        rec.onend = () => setListening(false)
        recognitionRef.current = rec
        setError(null)
        setListening(true)
        rec.start()
    }

    const pickImage = (file: File | undefined) => {
        if (!file) return
        if (!file.type.startsWith('image/')) { setError(t('quickEntry.onlyImage')); return }
        if (file.size > RECEIPT_MAX_BYTES) { setError(t('quickEntry.imageTooBig')); return }
        setError(null)
        setImage(file)
    }

    const canSend = (!!text.trim() || !!image) && !loading && !cooldown

    const submit = async (e?: FormEvent) => {
        e?.preventDefault()
        if (!canSend) return
        recognitionRef.current?.stop()
        setCooldown(true)
        window.setTimeout(() => setCooldown(false), COOLDOWN_MS)
        setLoading(true)
        setError(null)
        try {
            const result = image
                ? await aiService.parseReceipt(image)
                : await aiService.parseTransaction(text.trim())
            if (!result.success) {
                setError(result.errorMessage ?? t('quickEntry.notUnderstood'))
                return
            }
            onParsed(result)
            setText('')
            setImage(null)
        } catch (err) {
            setError(err instanceof Error ? err.message : t('quickEntry.genericError'))
        } finally {
            setLoading(false)
        }
    }

    return (
        <section aria-label={t('quickEntry.aria')} className="rounded-3xl bg-surface p-3 md:p-4">
            <form onSubmit={submit} className="flex flex-col gap-2">
                <div className="flex items-center gap-2 px-2 text-sm font-semibold text-text-primary">
                    <Sparkles size={16} className="text-primary-600" aria-hidden="true" />
                    {t('quickEntry.title')}
                    <span className="font-normal text-text-muted hidden sm:inline">{t('quickEntry.hint')}</span>
                </div>

                {preview && image && (
                    <div className="flex items-center gap-3 rounded-2xl bg-surface-muted p-2 motion-safe:animate-in motion-safe:fade-in">
                        <img src={preview} alt={t('quickEntry.imageAlt')} className="h-12 w-12 rounded-xl object-cover" />
                        <span className="min-w-0 flex-1 truncate text-sm text-text-secondary">{image.name}</span>
                        <button type="button" onClick={() => setImage(null)} aria-label={t('quickEntry.removeImage')} className={iconBtn}>
                            <X size={16} />
                        </button>
                    </div>
                )}

                <div className={`flex items-center gap-1 rounded-full border bg-surface-muted pl-4 pr-1 py-1 transition-colors
                    ${listening ? 'border-primary-500' : 'border-transparent focus-within:border-primary-500'}`}>
                    <label htmlFor="ai-quick-entry" className="sr-only">{t('quickEntry.inputLabel')}</label>
                    <input
                        id="ai-quick-entry"
                        value={text}
                        onChange={e => setText(e.target.value)}
                        placeholder={listening ? t('quickEntry.listening') : image ? t('quickEntry.imageNote') : t('quickEntry.placeholder')}
                        disabled={loading}
                        autoComplete="off"
                        className="min-w-0 flex-1 bg-transparent py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none"
                    />

                    <button
                        type="button"
                        onClick={toggleVoice}
                        disabled={!speechSupported || loading}
                        aria-pressed={listening}
                        aria-label={listening ? t('quickEntry.stopRecording') : t('quickEntry.speak')}
                        title={speechSupported ? undefined : t('quickEntry.noSpeech')}
                        className={`${iconBtn} ${listening ? 'bg-danger-50 text-danger-600 motion-safe:animate-pulse' : ''}`}
                    >
                        {listening ? <MicOff size={18} /> : <Mic size={18} />}
                    </button>

                    <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        disabled={loading}
                        aria-label={t('quickEntry.sendImage')}
                        className={iconBtn}
                    >
                        <ImagePlus size={18} />
                    </button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => { pickImage(e.target.files?.[0]); e.target.value = '' }}
                    />

                    <button
                        type="submit"
                        disabled={!canSend}
                        aria-label={t('quickEntry.send')}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-500 text-white transition
                            hover:bg-primary-700 active:scale-95 disabled:opacity-40
                            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
                    >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
                    </button>
                </div>

                {error && (
                    <p role="alert" className="px-2 text-sm text-danger-600">
                        {error}
                    </p>
                )}
            </form>
        </section>
    )
}
