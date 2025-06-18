# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Next.js 15 project bootstrapped with `create-next-app` using TypeScript and Tailwind CSS v4. The project uses the App Router architecture with React 19.

## Commands

### Development
- `npm run dev` - Start development server on http://localhost:3000
- `npm run build` - Build for production  
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

### Environment Variables
Copy `.env.example` to `.env.local` and configure:
```bash
# WebAuthn Configuration
WEBAUTHN_RP_NAME="Login Test Site"
WEBAUTHN_RP_ID="localhost"
WEBAUTHN_ORIGIN="http://localhost:3000"
```

### Font Configuration
The project uses Geist fonts (sans and mono) loaded via `next/font/google` with CSS variables for consistent typography.

## Architecture

- **App Router**: Uses Next.js App Router with `src/app/` directory structure
- **TypeScript**: Configured with strict mode and path aliases (`@/*` maps to `./src/*`)
- **Styling**: Tailwind CSS v4 with PostCSS configuration
- **Layout**: Root layout in `src/app/layout.tsx` handles global font loading and metadata
- **Main Page**: Entry point at `src/app/page.tsx`

## Authentication Demo Features

This site demonstrates various login methods:
- **ID/Password Registration**: Traditional username/password registration
- **Passkeys Registration**: Modern WebAuthn-based passwordless registration  
- **ID/Password Login**: Standard credential-based authentication
- **Passkeys Login**: WebAuthn passwordless authentication
- **Session Management**: 30-second cookie-based sessions with server validation
- **User Dashboard**: Protected page requiring authentication

## Dependencies

- **Material-UI v7**: Modern React UI framework for consistent design
- **SimpleWebAuthn**: Client and server libraries for WebAuthn/Passkeys implementation
- **js-cookie**: Client-side cookie management

## File Structure
```
src/
├── app/
│   ├── api/                    # Backend API routes
│   │   ├── login/              # Password-based login
│   │   ├── register/           # Password-based registration
│   │   ├── verify-session/     # Session validation
│   │   └── webauthn/          # WebAuthn endpoints
│   │       ├── register/       # Passkey registration
│   │       └── authenticate/   # Passkey authentication
│   ├── login/                  # Login pages
│   │   ├── page.tsx           # Main login (ID/Password + Passkeys)
│   │   └── dbsc/              # DBSC login placeholder
│   ├── register/              # Registration pages
│   │   ├── password/          # ID/Password registration
│   │   └── passkeys/          # Passkeys registration
│   ├── user/                  # Protected user dashboard
│   ├── layout.tsx             # Root layout with MUI theme
│   ├── page.tsx               # Home page with navigation
│   ├── theme.ts               # Material-UI theme configuration
│   └── globals.css            # Global styles
├── lib/
│   ├── auth.ts                # Password hashing utilities
│   └── storage.ts             # In-memory user/session storage
```

## Implementation Notes

- Uses in-memory storage for demo purposes (not production-ready)
- Sessions expire after 30 seconds for demonstration
- WebAuthn configured for localhost development
- Material-UI provides consistent, modern design
- Cookie-based authentication with both client and server validation

## このプロジェクトの目的
このプロジェクトでは、様々なログインのデモを提供します。具体的には以下の通りです。
- Register (ID/Password)
- Register (Passkeys)
- Login
- Login (DBSC)
- User Page
  
講演等で用いるため、デザインスタイルにこだわる必要があります。
MaterialUIを利用しながら、シンプルながらモダンな構造をとってください。
その他、必要なライブラリがあれば自由に利用してください。

SPA構成を取り、ドメイン駆動で実装してください。
コーディング規約は一般的なTypescript, Nextjsに従います。

## 各ページの設計指示
- Home
  - 以下へのページへアクセスするリンクを設けてください。
    - Register (ID/Password)
    - Register (Passkeys)
    - Login
    - Login (DBSC)
    - User Page
  - 1秒に1回、authorized_userというCookieの有無を確認し、console.log(`authorized_user cookie: ${authorized_user ?? "NA"}`)で表示してください。
- Register (ID/Password)
  - ID, Passwordでユーザを登録します。
  - ユーザ登録時は未ログインでよいです（ログインは必ずLoginページで行います）
  - BackでHomeへ戻れるようにリンクを設けておいてください。
- Register (Passkeys)
  - ID, Passkeysでユーザを登録します。
  - ユーザ登録時は未ログインでよいです（ログインは必ずLoginページで行います）
  - BackでHomeへ戻れるようにリンクを設けておいてください。
- Login
  - ID, Passwordでログインを行うか、Passkeysでログイン可能であればログインを行うようにしてください。
  - ログイン成功時のセッション時間は30秒で、authorized_userというcookieを使用してください
  - Expiresはサーバ、クライアント両方で管理をしてください。つまり、cookieのexipresは30秒でセットしてください。
  - このcookieはjavascriptでアクセス可能にするため、httponly属性は不要です。secure属性も不要です。
  - BackでHomeへ戻れるようにリンクを設けておいてください。
- Login (DBSC)
  - DBSC実装は追って指示をしますので、一旦未作成でよいです。
  - BackでHomeへ戻れるようにリンクを設けておいてください。
- User Page
  - authorized_userというcookieが付与されていて、かつサーバ側でも有効と判断できた場合、Hello {ID}. というように表示してください。
  - それ以外の場合、Authentication Requiredと表示してください。
  - BackでHomeへ戻れるようにリンクを設けておいてください。

## Memories
- 常にbuildが通るかチェックまでしてください。