/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf-8')
const rule = (selector: RegExp) => css.match(new RegExp(`${selector.source}\\s*\\{([^}]*)\\}`))?.[1] ?? ''

describe('chặn bôi đen / sao chép', () => {
    it('nội dung app không bôi đen được (có tiền tố cho Safari)', () => {
        expect(rule(/@layer base \{\s*body/)).toMatch(/-webkit-user-select: none;\s*user-select: none;/)
    })
    it('ô nhập liệu vẫn bôi đen và sao chép được', () => {
        expect(rule(/input,\s*textarea,\s*\[contenteditable="true"\]/)).toMatch(/-webkit-user-select: text;\s*user-select: text;/)
    })
})
