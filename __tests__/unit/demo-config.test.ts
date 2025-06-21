import { demoConfig } from '../../src/lib/demo-config'

describe('demo-config utilities', () => {
  const originalEnv = process.env

  beforeEach(() => {
    // Reset environment for each test
    process.env = { ...originalEnv }
  })

  afterAll(() => {
    process.env = originalEnv
  })

  describe('defaultUser configuration', () => {
    test('環境変数が設定されている場合、カスタム値を使用する', () => {
      process.env.DEMO_USER_ID = 'custom@example.com'
      process.env.DEMO_USER_PASSWORD = 'customPassword123'
      
      // Module needs to be re-imported to pick up new env vars
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.defaultUser.id).toBe('custom@example.com')
      expect(freshConfig.defaultUser.password).toBe('customPassword123')
    })

    test('環境変数が未設定の場合、デフォルト値を使用する', () => {
      delete process.env.DEMO_USER_ID
      delete process.env.DEMO_USER_PASSWORD
      
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.defaultUser.id).toBe('admin@macnica.co.jp')
      expect(freshConfig.defaultUser.password).toBe('password')
    })

    test('IDのみ環境変数が設定されている場合', () => {
      process.env.DEMO_USER_ID = 'custom@test.com'
      delete process.env.DEMO_USER_PASSWORD
      
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.defaultUser.id).toBe('custom@test.com')
      expect(freshConfig.defaultUser.password).toBe('password')
    })

    test('パスワードのみ環境変数が設定されている場合', () => {
      delete process.env.DEMO_USER_ID
      process.env.DEMO_USER_PASSWORD = 'customPassword'
      
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.defaultUser.id).toBe('admin@macnica.co.jp')
      expect(freshConfig.defaultUser.password).toBe('customPassword')
    })
  })

  describe('placeholders configuration', () => {
    test('すべてのプレースホルダー環境変数が設定されている場合', () => {
      process.env.DEMO_PLACEHOLDER_USER_ID = 'Custom User'
      process.env.DEMO_PLACEHOLDER_PASSWORD = 'customPlaceholderPassword'
      process.env.DEMO_PLACEHOLDER_EMAIL = 'custom@placeholder.com'
      
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.placeholders.userId).toBe('Custom User')
      expect(freshConfig.placeholders.password).toBe('customPlaceholderPassword')
      expect(freshConfig.placeholders.email).toBe('custom@placeholder.com')
    })

    test('プレースホルダー環境変数が未設定の場合、デフォルト値を使用する', () => {
      delete process.env.DEMO_PLACEHOLDER_USER_ID
      delete process.env.DEMO_PLACEHOLDER_PASSWORD
      delete process.env.DEMO_PLACEHOLDER_EMAIL
      
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.placeholders.userId).toBe('Test Taro')
      expect(freshConfig.placeholders.password).toBe('!QYYIWUOEUDJOIJwedqfrfg2345')
      expect(freshConfig.placeholders.email).toBe('test@example.com')
    })

    test('一部のプレースホルダー環境変数のみ設定されている場合', () => {
      process.env.DEMO_PLACEHOLDER_USER_ID = 'Partial User'
      delete process.env.DEMO_PLACEHOLDER_PASSWORD
      delete process.env.DEMO_PLACEHOLDER_EMAIL
      
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.placeholders.userId).toBe('Partial User')
      expect(freshConfig.placeholders.password).toBe('!QYYIWUOEUDJOIJwedqfrfg2345')
      expect(freshConfig.placeholders.email).toBe('test@example.com')
    })
  })

  describe('設定値の妥当性', () => {
    test('defaultUserのIDが有効なメール形式（デフォルト値）', () => {
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      expect(freshConfig.defaultUser.id).toMatch(emailRegex)
    })

    test('placeholderのemailが有効なメール形式（デフォルト値）', () => {
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      expect(freshConfig.placeholders.email).toMatch(emailRegex)
    })

    test('設定値が空文字列でない', () => {
      jest.resetModules()
      const { demoConfig: freshConfig } = require('../../src/lib/demo-config')
      
      expect(freshConfig.defaultUser.id).toBeTruthy()
      expect(freshConfig.defaultUser.password).toBeTruthy()
      expect(freshConfig.placeholders.userId).toBeTruthy()
      expect(freshConfig.placeholders.password).toBeTruthy()
      expect(freshConfig.placeholders.email).toBeTruthy()
    })
  })

  describe('オブジェクト構造の確認', () => {
    test('demoConfigが適切な構造を持っている', () => {
      expect(demoConfig).toHaveProperty('defaultUser')
      expect(demoConfig).toHaveProperty('placeholders')
      expect(demoConfig.defaultUser).toHaveProperty('id')
      expect(demoConfig.defaultUser).toHaveProperty('password')
      expect(demoConfig.placeholders).toHaveProperty('userId')
      expect(demoConfig.placeholders).toHaveProperty('password')
      expect(demoConfig.placeholders).toHaveProperty('email')
    })

    test('設定が読み取り専用として扱える', () => {
      const config = demoConfig
      expect(typeof config.defaultUser.id).toBe('string')
      expect(typeof config.defaultUser.password).toBe('string')
      expect(typeof config.placeholders.userId).toBe('string')
      expect(typeof config.placeholders.password).toBe('string')
      expect(typeof config.placeholders.email).toBe('string')
    })
  })
})