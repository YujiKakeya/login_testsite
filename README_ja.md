# ログインテストサイト

Passwords、Passkeys、Conditional login、Immediate loginを試すことができる認証テストサイトです。  
また、シームレスなPasskeys生成、Device-bound Session Credentials、SignalAPIによるPasskeys削除を試すことができます。  

## 注意

- このログインテストサイトでは、一般的には正しくない構成を一部取っています（たとえばCookieのHTTPOnly属性が無効化されているなど）。そのため、このコードをそのまま本番環境に移植するといったことは絶対にしないでください。

## 動作条件 (サーバ側)

- Node.js 18+
- npm または yarn

もしくは  

- Docker（オプション、コンテナ化デプロイメント用）

## 動作条件（ブラウザ側）

- Google Chrome Canary (以下のchrome://flagsを有効化する必要あり)
  - Experimental Web Platform features
    - Enabled
  - Device Bound Session Credentials (Standard)
    - Enable - Without Origin Trial Tokens
  - Device Bound Session Credentials (Standard) Persistence
    - Enabled
  - Device Bound Session Credentials (Standard) Refresh Quota
    - Disabled
  - Improved password change service
    - Enabled
  - Mark all credential as leaked
    - Enabled
  - Enable immediate mediation for WebAuthn get requests
    - Enabled

### インストール

#### オプション1: ローカル実行

1. リポジトリをクローン
2. 依存関係をインストール：

```bash
npm install
```

3. 環境変数を設定：

```bash
cp .env.example .env.local
```

4. 開発サーバーを起動：

```bash
npm run dev
```

5. ブラウザで [http://localhost:3000](http://localhost:3000) を開く

#### オプション2: Docker実行

1. リポジトリをクローン
2. Docker Composeで実行：

```bash
docker-compose up
```

3. ブラウザで [http://localhost:3000](http://localhost:3000) を開く


### 環境設定

`.env.local`を以下の変数で作成：

```bash
# WebAuthn設定
WEBAUTHN_RP_NAME="Login Test Site"
WEBAUTHN_RP_ID="localhost"
WEBAUTHN_ORIGIN="http://localhost:3000"

# セッション設定
SESSION_TIMEOUT_MS=30000  # 30秒（ミリ秒）

# DBSCトークン設定
DBSC_TOKEN_TIMEOUT_SECONDS=30

# デモデータ設定
DEMO_USER_ID="admin@example.com"
DEMO_USER_PASSWORD="password"
DEMO_PLACEHOLDER_USER_ID="Test Taro"
DEMO_PLACEHOLDER_PASSWORD="!QYYIWUOEUDJOIJwedqfrfg2345"
DEMO_PLACEHOLDER_EMAIL="test@example.com"
DEMO_SITE_NAME="Login Test Site"
DEMO_COMPANY_NAME="Demo Company"
DEMO_SITE_DESCRIPTION="Demo site for various login methods"
```

## プロジェクト構造

```
src/
├── app/
│   ├── api/                          # バックエンドAPIルート
│   │   ├── change-password/          # パスワード変更API
│   │   │   └── route.ts             # パスワード更新用POSTハンドラ
│   │   ├── dbsc/                     # DBSCプロトコルエンドポイント
│   │   │   ├── refresh/route.ts     # DBSCセッション更新
│   │   │   └── registration/route.ts # DBSCトークン登録
│   │   ├── login/                    # パスワードベース認証
│   │   │   └── route.ts             # ログイン用POSTハンドラ
│   │   ├── register/                 # ユーザー登録
│   │   │   └── route.ts             # 登録用POSTハンドラ
│   │   ├── session-config/           # セッション設定API
│   │   │   └── route.ts             # セッション設定用GETハンドラ
│   │   ├── storage/                  # ストレージ管理
│   │   │   └── initialize/route.ts  # ストレージ初期化/リセット
│   │   ├── user/                     # ユーザー管理
│   │   │   └── delete/route.ts      # ユーザー削除用DELETEハンドラ
│   │   ├── users/                    # ユーザーリスト
│   │   │   └── route.ts             # 全ユーザー用GETハンドラ
│   │   └── webauthn/                 # WebAuthnエンドポイント
│   │       ├── authenticate/         # パスキー認証
│   │       │   ├── begin/route.ts   # 認証セレモニー開始
│   │       │   └── verify/route.ts  # 認証レスポンス検証
│   │       ├── config/               # WebAuthn設定
│   │       │   └── route.ts         # WebAuthnクライアント設定取得
│   │       └── register/             # パスキー登録
│   │           ├── begin/route.ts   # 登録セレモニー開始
│   │           └── verify/route.ts  # 登録レスポンス検証
│   ├── change-password/              # パスワード変更ページ
│   │   └── page.tsx                 # パスワード変更フォーム
│   ├── components/                   # 再利用可能UIコンポーネント
│   │   ├── ThemeToggle.tsx          # ダーク/ライトテーマ切り替え
│   │   └── common/                   # 共通UIコンポーネント
│   │       ├── AuthCard.tsx         # 認証カードラッパー
│   │       ├── FormContainer.tsx    # フォームレイアウトコンテナ
│   │       ├── LoadingButton.tsx    # ローディング状態付きボタン
│   │       ├── MessageAlert.tsx     # メッセージ/エラー表示
│   │       └── index.ts             # コンポーネントエクスポート
│   ├── contexts/                     # Reactコンテキスト
│   │   └── ThemeContext.tsx         # テーマ状態管理
│   ├── login/                        # ログインページ
│   │   ├── conditional_ui_login/     # 条件付きUI調停
│   │   │   └── page.tsx             # 条件付きログイン実装
│   │   ├── immediate_login/          # 即座調停
│   │   │   └── page.tsx             # 即座ログイン（Chrome Canary）
│   │   ├── passkey/                  # パスキーログイン
│   │   │   └── page.tsx             # WebAuthn認証
│   │   ├── password/                 # パスワードログイン
│   │   │   └── page.tsx             # 従来のログインフォーム
│   │   └── password_conditional_create/ # パスワード + 条件付きパスキー
│   │       └── page.tsx             # オプションのパスキー作成付きログイン
│   ├── register/                     # 登録ページ
│   │   ├── passkey/                  # パスキー登録
│   │   │   └── page.tsx             # WebAuthn登録
│   │   └── password/                 # パスワード登録
│   │       └── page.tsx             # 従来の登録フォーム
│   ├── user/                         # 保護されたユーザーダッシュボード
│   │   └── page.tsx                 # ユーザープロフィールとセッション情報
│   ├── users/                        # ユーザー管理ページ
│   │   └── page.tsx                 # ユーザーリストと管理
│   ├── ThemeWrapper.tsx             # タイマー付きMaterial-UIテーマプロバイダー
│   ├── globals.css                  # グローバルスタイル
│   ├── layout.tsx                   # テーマラッパー付きルートレイアウト
│   ├── page.tsx                     # 認証メニュー付きホームページ
│   └── theme.ts                     # Material-UIテーマ設定
├── lib/
│   ├── hooks/                        # カスタムReactフック
│   │   └── use-api.ts               # APIリクエストフック
│   ├── api-service.ts               # クライアントリクエスト用APIサービス層
│   ├── api-utils.ts                 # サーバー用APIヘルパー関数
│   ├── auth.ts                      # パスワードハッシュ化と認証
│   ├── constants.ts                 # アプリケーション定数とエラーメッセージ
│   ├── cookie-utils.ts              # クッキー管理ユーティリティ
│   ├── dbsc.ts                      # DBSCプロトコル実装
│   ├── dbsc-config.ts               # DBSC設定と環境
│   ├── demo-config.ts               # デモデータ設定
│   ├── error-utils.ts               # エラーハンドリングユーティリティ
│   ├── form-utils.ts                # フォームハンドリングと検証
│   ├── session-config.ts            # セッションタイムアウト設定
│   ├── session-utils.ts             # セッション管理ユーティリティ
│   ├── storage.ts                   # JSONファイルベースユーザー/セッションストレージ
│   ├── types.ts                     # TypeScript型定義
│   ├── validation-schemas.ts        # 入力検証スキーマ
│   ├── webauthn-config.ts           # WebAuthn設定
│   └── webauthn-utils.ts            # WebAuthnヘルパー関数
└── storage/                          # JSONデータファイル（自動生成）
    ├── users.json                   # ユーザーアカウントデータ
    ├── sessions.json                # アクティブセッション
    └── challenges.json              # WebAuthnチャレンジ
```

## APIエンドポイント

### 認証

- `POST /api/register` - ユーザー登録
- `POST /api/login` - パスワード認証
- `POST /api/webauthn/register/*` - WebAuthn登録
- `POST /api/webauthn/authenticate/*` - WebAuthn認証

### セッション管理

- `GET /api/session-config` - セッション設定
- `POST /api/verify-session` - セッション検証

### アカウント管理

- `POST /api/change-password` - パスワード更新
- `POST /api/user/delete` - アカウント削除
- `GET /api/users` - ユーザーリスト
- `POST /api/storage/initialize` - ストレージ初期化/リセット

### DBSCサポート

- `POST /api/dbsc/registration` - DBSCトークン登録
- `POST /api/dbsc/refresh` - DBSCセッション更新

### 設定

- `GET /api/session-config` - セッションタイムアウト設定
- `GET /api/webauthn/config` - WebAuthnクライアント設定


## スクリプト

```bash
# 開発
npm run dev              # 開発サーバー起動

# プロダクション
npm run build            # プロダクション用ビルド
npm run start            # プロダクションサーバー起動

# コード品質
npm run lint             # ESLint実行

# テスト
npm run test             # 全テスト実行
npm run test:unit        # ユニットテストのみ実行
npm run test:integration # 統合テストのみ実行
npm run test:api         # APIテストのみ実行
npm run test:watch       # ウォッチモードでテスト実行
npm run test:coverage    # カバレッジレポート付きテスト実行
npm run test:ci          # CI/CD用テスト実行
```

## ライセンス

MIT License - 教育およびデモンストレーション目的でのプロジェクトを参照してください。
