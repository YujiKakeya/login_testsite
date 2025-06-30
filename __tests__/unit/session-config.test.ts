import { getSessionTimeoutSeconds, getSessionTimeoutMs } from '../../src/lib/session-config'

describe('session-config utilities', () => {
  describe('getSessionTimeoutSeconds', () => {
    const originalEnv = process.env

    beforeEach(() => {
      // Reset environment for each test
      process.env = { ...originalEnv }
    })

    afterAll(() => {
      process.env = originalEnv
    })

    test('環境変数が設定されている場合、その値を返す', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '60'
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBe(60)
    })

    test('環境変数が未設定の場合、デフォルト値30を返す', () => {
      delete process.env.SESSION_TIMEOUT_SECONDS
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBe(30)
    })

    test('環境変数が空文字列の場合、デフォルト値を返す', () => {
      process.env.SESSION_TIMEOUT_SECONDS = ''
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBe(30)
    })

    test('環境変数が数値でない場合、NaNを返す', () => {
      process.env.SESSION_TIMEOUT_SECONDS = 'invalid-number'
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBeNaN()
    })

    test('環境変数が負の数値の場合、その値を返す', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '-1'
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBe(-1)
    })

    test('環境変数が0の場合、0を返す', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '0'
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBe(0)
    })

    test('環境変数が浮動小数点数の場合、整数に変換される', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '45.5'
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBe(45)
    })

    test('環境変数が非常に大きな数値の場合', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '999999'
      const timeout = getSessionTimeoutSeconds()
      expect(timeout).toBe(999999)
    })

    test('複数回呼び出しでも一貫した値を返す', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '45'
      const timeout1 = getSessionTimeoutSeconds()
      const timeout2 = getSessionTimeoutSeconds()
      const timeout3 = getSessionTimeoutSeconds()
      
      expect(timeout1).toBe(timeout2)
      expect(timeout2).toBe(timeout3)
      expect(timeout1).toBe(45)
    })
  })

  describe('getSessionTimeoutMs', () => {
    const originalEnv = process.env

    beforeEach(() => {
      // Reset environment for each test
      process.env = { ...originalEnv }
    })

    afterAll(() => {
      process.env = originalEnv
    })

    test('秒を正しくミリ秒に変換する', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '30'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(30000)
    })

    test('60秒を60000ミリ秒に変換する', () => {
      process.env.SESSION_TIMEOUT_SECONDS = '60'
      const timeout = getSessionTimeoutMs()
      expect(timeout).toBe(60000)
    })
  })
})