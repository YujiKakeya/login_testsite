import { hashPassword, verifyPassword } from '../../src/lib/auth'

describe('auth utilities', () => {
  describe('hashPassword', () => {
    test('正常なパスワードをハッシュ化できる', () => {
      const password = 'testPassword123'
      const hash = hashPassword(password)
      
      expect(hash).toBeDefined()
      expect(hash).not.toBe(password)
      expect(hash.length).toBeGreaterThan(0)
      // SHA256 hash is 64 characters hex string
      expect(hash).toMatch(/^[a-f0-9]{64}$/)
    })

    test('空文字列パスワードを適切に処理する', () => {
      const password = ''
      const hash = hashPassword(password)
      
      expect(hash).toBeDefined()
      expect(hash).not.toBe(password)
      expect(hash).toMatch(/^[a-f0-9]{64}$/)
    })

    test('特殊文字を含むパスワードを処理する', () => {
      const password = 'test@#$%^&*()_+{}|:<>?[]\\;\'",./`~'
      const hash = hashPassword(password)
      
      expect(hash).toBeDefined()
      expect(hash).not.toBe(password)
      expect(hash).toMatch(/^[a-f0-9]{64}$/)
    })

    test('同じパスワードで同じハッシュが生成される（決定的）', () => {
      const password = 'testPassword123'
      const hash1 = hashPassword(password)
      const hash2 = hashPassword(password)
      
      // SHA256 is deterministic - same input produces same output
      expect(hash1).toBe(hash2)
      expect(verifyPassword(password, hash1)).toBe(true)
      expect(verifyPassword(password, hash2)).toBe(true)
    })

    test('非常に長いパスワードを処理する', () => {
      const password = 'a'.repeat(1000)
      const hash = hashPassword(password)
      
      expect(hash).toBeDefined()
      expect(hash).toMatch(/^[a-f0-9]{64}$/)
      expect(verifyPassword(password, hash)).toBe(true)
    })
  })

  describe('verifyPassword', () => {
    const password = 'testPassword123'
    let hash: string

    beforeEach(() => {
      hash = hashPassword(password)
    })

    test('正しいパスワードで認証成功', () => {
      const result = verifyPassword(password, hash)
      expect(result).toBe(true)
    })

    test('間違ったパスワードで認証失敗', () => {
      const wrongPassword = 'wrongPassword'
      const result = verifyPassword(wrongPassword, hash)
      expect(result).toBe(false)
    })

    test('空文字列パスワードで認証失敗', () => {
      const emptyPassword = ''
      const result = verifyPassword(emptyPassword, hash)
      expect(result).toBe(false)
    })

    test('無効なハッシュ値で適切にエラーハンドリング', () => {
      const invalidHash = 'invalid-hash'
      const result = verifyPassword(password, invalidHash)
      expect(result).toBe(false)
    })

    test('空文字列ハッシュで適切にエラーハンドリング', () => {
      const emptyHash = ''
      const result = verifyPassword(password, emptyHash)
      expect(result).toBe(false)
    })

    test('大文字小文字を区別する', () => {
      const passwordUpper = 'TESTPASSWORD123'
      const result = verifyPassword(passwordUpper, hash)
      expect(result).toBe(false)
    })

    test('ホワイトスペースの差異を検出する', () => {
      const passwordWithSpace = ' testPassword123 '
      const result = verifyPassword(passwordWithSpace, hash)
      expect(result).toBe(false)
    })
  })

  describe('エッジケース', () => {
    test('Unicode文字を含むパスワード', () => {
      const unicodePassword = 'test日本語🎌パスワード'
      const hash = hashPassword(unicodePassword)
      
      expect(verifyPassword(unicodePassword, hash)).toBe(true)
      expect(verifyPassword('test日本語🎌', hash)).toBe(false)
    })

    test('既知のテストケース - デモユーザーパスワード', () => {
      const demoPassword = 'password'
      const expectedHash = hashPassword(demoPassword)
      
      expect(verifyPassword(demoPassword, expectedHash)).toBe(true)
      expect(verifyPassword('wrongpassword', expectedHash)).toBe(false)
    })
  })
})