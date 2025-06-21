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
- **Passkey Registration**: Modern WebAuthn-based passwordless registration  
- **ID/Password Login**: Standard credential-based authentication
- **Passkey Login**: WebAuthn passwordless authentication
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
│   │   └── passkey/          # Passkey registration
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

## Project Purpose

This project provides demonstrations of various login methods:
- Register (ID/Password)
- Register (Passkey)
- Login
- Login (DBSC)
- User Page

Design should be modern and simple using MaterialUI. Additional libraries can be used as needed.

Use SPA architecture with domain-driven implementation following standard TypeScript and Next.js conventions.

## Page Design Requirements

### Home
- Provide navigation links to all pages
- Monitor authorized_user cookie every second for demo purposes

### Register (ID/Password)
- Traditional username/password registration
- Registration does not require login (login must be done via Login page)
- Provide Back link to Home

### Register (Passkey)
- WebAuthn passkey registration
- Registration does not require login (login must be done via Login page)
- Provide Back link to Home

### Login
- Support both ID/Password and Passkey authentication
- 30-second session timeout using authorized_user cookie
- Cookie expires managed on both client and server
- Cookie accessible via JavaScript (no httpOnly/secure for demo)
- Provide Back link to Home

### Login (DBSC)
- DBSC implementation pending
- Provide Back link to Home

### User Page
- Display "Hello {ID}" if authorized_user cookie is valid on server
- Display "Authentication Required" otherwise
- Provide Back link to Home

## Development Notes
- Always ensure build passes