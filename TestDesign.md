# Login Test Site - テスト戦略計画書

## 1. 概要

### 1.1 目的
本文書は、Login Test Siteプロジェクトにおける包括的なテスト戦略を定義し、品質保証のためのテストアプローチを明確化することを目的とする。

### 1.2 スコープ
- 単体テスト（Unit Tests）
- コンポーネントテスト（Component Tests）
- APIテスト（API Tests）
- 統合テスト（Integration Tests）
- エンドツーエンドテスト（E2E Tests）

## 2. テスト戦略概要

### 2.1 テストピラミッド構成
```
    /\
   /E2E\     ← 少数：重要なユーザーフロー
  /------\
 /API+INT\ ← 中程度：API・統合テスト
/----------\
|   UNIT   | ← 多数：ロジック・ユーティリティ
\----------/
```

### 2.2 テストフレームワーク選定
- **単体テスト**: Jest + @testing-library/jest-dom
- **コンポーネントテスト**: React Testing Library
- **APIテスト**: Jest + Supertest
- **E2Eテスト**: Playwright
- **カバレッジ**: Istanbul (Jest内蔵)

## 3. テスト対象領域

### 3.1 単体テスト対象
#### 3.1.1 ユーティリティ関数 (`/src/lib/`)
```typescript
// テスト対象ファイル一覧
- auth.ts                    // パスワードハッシュ化・検証
- storage.ts                 // JSON ファイル操作
- session-config.ts          // セッション設定
- demo-config.ts            // デモ設定
- cookie-utils.ts           // クッキー操作
- form-utils.ts             // フォームバリデーション
- validation-schemas.ts     // 入力検証
- error-utils.ts            // エラーハンドリング
- api-utils.ts              // API共通処理
```

#### 3.1.2 テストケース例
```typescript
// auth.ts のテストケース
describe('auth utilities', () => {
  describe('hashPassword', () => {
    test('正常なパスワードをハッシュ化できる')
    test('空文字列パスワードを適切に処理する')
    test('特殊文字を含むパスワードを処理する')
  })
  
  describe('verifyPassword', () => {
    test('正しいパスワードで認証成功')
    test('間違ったパスワードで認証失敗')
    test('無効なハッシュ値で適切にエラーハンドリング')
  })
})
```

### 3.2 APIテスト対象
#### 3.2.1 認証API
```typescript
// テスト対象エンドポイント
POST /api/register           // ユーザー登録
POST /api/login              // パスワードログイン
POST /api/change-password    // パスワード変更
POST /api/user/delete        // アカウント削除
POST /api/storage/initialize // ストレージ初期化
GET  /api/users              // ユーザー一覧
GET  /api/session-config     // セッション設定
```

#### 3.2.2 APIテストケース例
```typescript
describe('POST /api/register', () => {
  test('正常な登録データで成功レスポンス')
  test('重複ユーザーIDで409エラー')
  test('無効なパスワードで400エラー')
  test('必須フィールド欠損で400エラー')
})

describe('POST /api/login', () => {
  test('正しい認証情報でログイン成功')
  test('間違ったパスワードで401エラー')
  test('存在しないユーザーで401エラー')
  test('セッションクッキーが適切に設定される')
})
```

### 3.3 コンポーネントテスト対象
#### 3.3.1 ページコンポーネント
```typescript
// テスト対象コンポーネント
- src/app/page.tsx                    // ホームページ
- src/app/register/password/page.tsx  // パスワード登録
- src/app/login/password/page.tsx     // パスワードログイン
- src/app/user/page.tsx              // ユーザーダッシュボード
- src/app/users/page.tsx             // ユーザー管理
- src/app/change-password/page.tsx   // パスワード変更
```

#### 3.3.2 コンポーネントテストケース例
```typescript
describe('Password Registration Page', () => {
  test('フォームが正しく表示される')
  test('バリデーションエラーが適切に表示される')
  test('成功時に適切なメッセージが表示される')
  test('Backボタンでホームに戻る')
  test('ローディング状態が正しく表示される')
  test('API エラー時のエラーメッセージ表示')
})

describe('User Dashboard', () => {
  test('認証済みユーザーの情報が表示される')
  test('未認証時に認証要求メッセージが表示される')
  test('ログアウトボタンが機能する')
  test('アカウント削除ダイアログが正しく動作する')
  test('ストレージ初期化ダイアログが正しく動作する')
})
```

### 3.4 統合テスト対象
#### 3.4.1 認証フロー
```typescript
describe('Authentication Flow Integration', () => {
  test('ユーザー登録 → ログイン → ダッシュボードアクセス')
  test('ログイン → セッション期限切れ → 再認証要求')
  test('パスワード変更 → 新パスワードでログイン')
  test('アカウント削除 → ログイン不可確認')
  test('ストレージ初期化 → デフォルトユーザーのみ存在確認')
})
```

#### 3.4.2 セッション管理
```typescript
describe('Session Management Integration', () => {
  test('ログイン後のセッション作成確認')
  test('セッション期限切れの自動ログアウト')
  test('複数セッションの管理')
  test('ログアウト後のセッション削除確認')
})
```

### 3.5 E2Eテスト対象（制限付き）
#### 3.5.1 基本ユーザーフロー
```typescript
describe('E2E User Flows', () => {
  test('新規ユーザー登録からダッシュボードアクセスまで')
  test('既存ユーザーのログインフロー')
  test('パスワード変更フロー')
  test('ユーザー管理機能の基本操作')
})
```

## 4. 除外事項・制限事項

### 4.1 完全除外項目
```typescript
// テスト対象外の機能
❌ WebAuthn/Passkey 関連機能
  - navigator.credentials API の呼び出し
  - 生体認証プロセス
  - ハードウェアセキュリティキー
  - Passkey登録・認証フロー

❌ ブラウザ固有のAdvanced機能
  - Chrome Immediate Mediation
  - Conditional UI Mediation
  - ブラウザ固有のWebAuthn実装差異

❌ DBSC (Device-Bound Session Credentials)
  - デバイスバインディング
  - クリプトグラフィック署名検証
  - デバイス固有のトークン生成

❌ 実際のネットワーク環境依存
  - 実際のHTTPS証明書検証
  - クロスオリジン動作
  - 実運用環境固有の動作
```

### 4.2 制限付きテスト項目
```typescript
// モック・スタブを使用してテストする項目
⚠️ ファイルシステム操作
  - JSON ファイルの読み書き → メモリ内モック使用
  
⚠️ クッキー操作
  - ブラウザのクッキー動作 → jsdom環境でのシミュレーション
  
⚠️ 時間依存処理
  - セッション期限切れ → Jest タイマーモック使用
  
⚠️ 外部依存関係
  - 環境変数 → テスト用設定値使用
```

## 5. テストデータ戦略

### 5.1 テストデータ管理
```typescript
// テスト用データ構造
interface TestDataSets {
  validUsers: User[]
  invalidInputs: InvalidInputData[]
  mockSessions: Session[]
  apiResponses: MockApiResponse[]
}

// テストデータファイル構成
__tests__/
├── fixtures/
│   ├── users.json          // テストユーザーデータ
│   ├── sessions.json       // テストセッションデータ
│   └── api-responses.json  // モックAPIレスポンス
├── helpers/
│   ├── test-utils.tsx      // テスト用ユーティリティ
│   ├── mock-storage.ts     // ストレージモック
│   └── setup.ts           // テスト環境セットアップ
```

### 5.2 モック戦略
```typescript
// モック対象の明確化
- ファイルシステム操作 (fs module)
- クッキー操作 (js-cookie)
- Date/Timer関連 (Jest timers)
- 環境変数 (process.env)
- ネットワークリクエスト (MSW使用検討)
```

## 6. テスト実行戦略

### 6.1 テスト分類とタグ付け
```json
{
  "scripts": {
    "test": "jest",
    "test:unit": "jest --testPathPattern=unit",
    "test:integration": "jest --testPathPattern=integration",
    "test:api": "jest --testPathPattern=api",
    "test:e2e": "playwright test",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:ci": "jest --ci --coverage --watchAll=false"
  }
}
```

### 6.2 CI/CD統合
```yaml
# GitHub Actions設定例
- name: Run Unit Tests
  run: npm run test:unit
  
- name: Run API Tests  
  run: npm run test:api
  
- name: Run Integration Tests
  run: npm run test:integration
  
- name: E2E Tests (Limited)
  run: npm run test:e2e
  if: github.event_name == 'pull_request'
```

## 7. カバレッジ目標

### 7.1 カバレッジターゲット
```typescript
// Jest設定でのカバレッジ閾値
coverageThreshold: {
  global: {
    branches: 70,
    functions: 80,
    lines: 75,
    statements: 75
  },
  './src/lib/': {
    branches: 85,
    functions: 90,
    lines: 85,
    statements: 85
  }
}
```

### 7.2 カバレッジ除外項目
```typescript
// カバレッジ計算から除外
coveragePathIgnorePatterns: [
  '/node_modules/',
  '/__tests__/',
  '/src/app/.*\\.tsx$',  // 一部のページコンポーネント
  '/src/lib/webauthn-.*', // WebAuthn関連ファイル
  '/src/lib/dbsc\\.ts'    // DBSC関連ファイル
]
```

## 8. 実装スケジュール

### 8.1 フェーズ1: 基盤整備（1週間）
- テスト環境セットアップ
- Jest・React Testing Library設定
- モック・フィクスチャ作成
- CI/CD統合

### 8.2 フェーズ2: 単体テスト（2週間）
- ユーティリティ関数テスト
- バリデーション・エラーハンドリング
- 設定・定数ファイル

### 8.3 フェーズ3: APIテスト（1.5週間）
- 認証API
- ユーザー管理API
- セッション管理API

### 8.4 フェーズ4: コンポーネント・統合テスト（2週間）
- ページコンポーネント
- 認証フロー統合テスト
- エラーハンドリング統合

### 8.5 フェーズ5: E2E・最終検証（1週間）
- 基本ユーザーフロー
- カバレッジ確認・改善
- ドキュメント整備

## 9. リスクと対策

### 9.1 技術的リスク
| リスク | 影響度 | 対策 |
|--------|--------|------|
| WebAuthn機能のテスト不可 | 中 | 手動テストシナリオで補完 |
| ファイルI/O依存のテスト複雑化 | 低 | モック使用で解決 |
| セッション期限切れテストの困難さ | 低 | Jestタイマーモック使用 |

### 9.2 スケジュールリスク
| リスク | 影響度 | 対策 |
|--------|--------|------|
| モック作成の複雑化 | 中 | 段階的実装・優先度設定 |
| E2Eテストの不安定性 | 低 | 基本フローのみに限定 |

## 10. 成功指標

### 10.1 定量的指標
- コードカバレッジ：75%以上
- 単体テスト：100件以上
- APIテスト：30件以上
- 統合テスト：15件以上
- E2Eテスト：5件以上

### 10.2 定性的指標
- リファクタリング時の安全性向上
- バグ検出率の向上
- 開発者の信頼性向上
- デプロイメントの安全性確保

---

**注意**: 本計画書は、プロジェクトの技術的制約（WebAuthn、DBSC等のブラウザ固有機能）を考慮し、現実的なテスト戦略を提示している。完全なテストカバレッジよりも、実装可能で保守性の高いテストスイートの構築を優先している。