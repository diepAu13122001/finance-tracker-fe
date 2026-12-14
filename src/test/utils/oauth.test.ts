import { describe, it, expect } from 'vitest'
import { parseOAuthHash } from '@/utils/oauth'

describe('parseOAuthHash', () => {
    it('đọc vé', () => {
        expect(parseOAuthHash('#ticket=AbC_123-xyzLONGticket')).toEqual({ kind: 'ticket', ticket: 'AbC_123-xyzLONGticket' })
    })
    it('đọc mã lỗi đã biết', () => {
        expect(parseOAuthHash('#error=cancelled')).toEqual({ kind: 'error', code: 'cancelled' })
    })
    it('mã lỗi lạ hoặc vé sai định dạng không được hiện ra giao diện', () => {
        expect(parseOAuthHash('#error=<script>')).toEqual({ kind: 'error', code: 'unknown' })
        expect(parseOAuthHash('#ticket=a b')).toEqual({ kind: 'none' })
    })
    it('không có gì', () => {
        expect(parseOAuthHash('')).toEqual({ kind: 'none' })
    })
})
