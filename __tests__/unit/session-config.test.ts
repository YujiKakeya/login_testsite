import { getSessionTimeoutMs } from '../../src/lib/session-config'

describe('session-config utilities', () => {
  describe('getSessionTimeoutMs', () => {
    const originalEnv = process.env

    beforeEach(() => {
      // Reset environment for each test
      process.env = { ...originalEnv }
    })

    afterAll(() => {
      process.env = originalEnv
    })

    test('環境変数が設定されている場合、その値を返す', () => {
      process.env.SESSION_TIMEOUT_MS = '60000'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(60000)
    })

    test('環境変数が未設定の場合、デフォルト値30000を返す', () => {
      delete process.env.SESSION_TIMEOUT_MS
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(30000)
    })

    test('環境変数が空文字列の場合、デフォルト値を返す', () => {
      process.env.SESSION_TIMEOUT_MS = ''
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(30000)
    })

    test('環境変数が数値でない場合、NaNを返す', () => {
      process.env.SESSION_TIMEOUT_MS = 'invalid-number'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBeNaN()
    })

    test('環境変数が負の数値の場合、その値を返す', () => {
      process.env.SESSION_TIMEOUT_MS = '-1000'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(-1000)
    })

    test('環境変数が0の場合、0を返す', () => {
      process.env.SESSION_TIMEOUT_MS = '0'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(0)
    })

    test('環境変数が浮動小数点数の場合、整数に変換される', () => {
      process.env.SESSION_TIMEOUT_MS = '45000.5'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(45000)
    })

    test('環境変数が非常に大きな数値の場合', () => {
      process.env.SESSION_TIMEOUT_MS = '999999999'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(999999999)
    })

    test('複数回呼び出しでも一貫した値を返す', () => {
      process.env.SESSION_TIMEOUT_MS = '45000'
      const timeout1 = getSessionTimeoutMs()
      const timeout2 = getSessionTimeoutMs()
      const timeout3 = getSessionTimeoutMs()
      
      expect(timeout1).toBe(timeout2)
      expect(timeout2).toBe(timeout3)
      expect(timeout1).toBe(45000)
    })
  })
})