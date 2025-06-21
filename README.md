# Login Test Site

A comprehensive authentication demonstration platform built with Next.js 15, showcasing various modern login methods including traditional passwords, WebAuthn passkeys, conditional UI mediation, and immediate login with DBSC (Device-Bound Session Credentials) support.

## Features

### Authentication Methods
- **ID/Password Registration & Login** - Traditional username/password authentication
- **Passkey Registration & Login** - Modern WebAuthn-based passwordless authentication
- **Conditional UI Login** - WebAuthn conditional UI mediation for seamless passkey selection
- **Immediate Login** - Chrome's Immediate Mediation for instant sign-in
- **Password Conditional Create** - Login with password and optionally create passkey
- **DBSC Integration** - Device-bound session credentials for enhanced security

### Advanced Features
- **Real-time Session Monitoring** - Live cookie status monitoring on homepage
- **User Management** - Complete user listing and account deletion capabilities
- **Password Change** - Secure password update functionality
- **Session Configuration** - Flexible timeout settings via environment variables
- **Demo Data Management** - Pre-configured demo users and placeholders
- **Storage Management** - Initialize/reset storage functionality for demonstrations

### Security Features
- **Session Management** - Configurable timeout (default: 30 seconds for demo)
- **Cookie-based Authentication** - Client-accessible cookies for demonstration
- **Account Management** - Password changes and account deletion
- **WebAuthn Support** - Full native navigator.credentials API implementation
- **DBSC Protocol** - Device-bound session credentials implementation

### Technical Stack
- **Next.js 15** with App Router and React 19
- **TypeScript** with strict configuration
- **Material-UI v7** for modern UI components and icons
- **Tailwind CSS v4** for utility-first styling
- **js-cookie** for client-side cookie management
- **jsonwebtoken** for JWT token handling
- **JSON File Storage** for persistent demo data (not production-ready)

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Docker (optional, for containerized deployment)

### Installation

#### Option 1: Local Development

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env.local
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

#### Option 2: Docker Development

1. Clone the repository
2. Run with Docker Compose:
```bash
# For production build
docker-compose up app

# For development with hot reload
docker-compose --profile dev up dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

#### Option 3: Docker Production

1. Build the Docker image:
```bash
docker build -t login-testsite .
```

2. Run the container:
```bash
docker run -p 3000:3000 \
  -e WEBAUTHN_RP_NAME="Login Test Site" \
  -e WEBAUTHN_RP_ID="localhost" \
  -e WEBAUTHN_ORIGIN="http://localhost:3000" \
  login-testsite
```

### Environment Configuration

Create `.env.local` with the following variables:

```bash
# WebAuthn Configuration
WEBAUTHN_RP_NAME="Login Test Site"
WEBAUTHN_RP_ID="localhost"
WEBAUTHN_ORIGIN="http://localhost:3000"

# Session Configuration
SESSION_TIMEOUT_MS=30000  # 30 seconds in milliseconds

# DBSC Token Configuration
DBSC_TOKEN_TIMEOUT_SECONDS=30

# Demo Data Configuration
DEMO_USER_ID="admin@example.com"
DEMO_USER_PASSWORD="password"
DEMO_PLACEHOLDER_USER_ID="Test Taro"
DEMO_PLACEHOLDER_PASSWORD="!QYYIWUOEUDJOIJwedqfrfg2345"
DEMO_PLACEHOLDER_EMAIL="test@example.com"
DEMO_SITE_NAME="Login Test Site"
DEMO_COMPANY_NAME="Demo Company"
DEMO_SITE_DESCRIPTION="Demo site for various login methods"
```

## Usage

### Demo Flow
1. **Register** an account using either ID/Password or Passkeys
2. **Login** using various authentication methods
3. **Access User Dashboard** to view session information
4. **Manage Account** - change password or delete account
5. **Initialize Storage** - reset all data to demo state (from User page)
6. **Test Immediate Login** (requires Chrome Canary with flag enabled)

### Immediate Mediation Setup
For Immediate Login testing:
1. Use Chrome Canary
2. Enable flag: `chrome://flags/#web-authentication-immediate-get`
3. Save passwords/passkeys in Chrome
4. Test automatic login

## Project Structure

```
src/
├── app/
│   ├── api/                          # Backend API routes
│   │   ├── login/                    # Password-based authentication
│   │   ├── register/                 # User registration
│   │   ├── webauthn/                 # WebAuthn endpoints
│   │   │   ├── register/             # Passkey registration
│   │   │   ├── authenticate/         # Passkey authentication
│   │   │   └── config/               # WebAuthn configuration
│   │   ├── dbsc/                     # DBSC protocol endpoints
│   │   ├── change-password/          # Password change API
│   │   ├── user/delete/              # User deletion API
│   │   ├── users/                    # User listing API
│   │   ├── storage/initialize/       # Storage initialization API
│   │   └── session-config/           # Session configuration API
│   ├── login/                        # Login pages
│   │   ├── password/                 # Password login
│   │   ├── passkey/                  # Passkey login
│   │   ├── conditional_ui_login/     # Conditional UI mediation
│   │   ├── immediate_login/          # Immediate mediation
│   │   └── password_conditional_create/ # Password + conditional passkey creation
│   ├── register/                     # Registration pages
│   │   ├── password/                 # Password registration
│   │   └── passkey/                  # Passkey registration
│   ├── user/                         # Protected user dashboard
│   ├── users/                        # User management page
│   ├── change-password/              # Password change page
│   ├── ThemeWrapper.tsx             # Material-UI theme provider
│   ├── layout.tsx                   # Root layout
│   └── page.tsx                     # Homepage with navigation
├── lib/
│   ├── auth.ts                      # Password hashing utilities
│   ├── storage.ts                   # JSON file-based user/session storage
│   ├── webauthn-utils.ts            # WebAuthn helper functions
│   ├── webauthn-config.ts           # WebAuthn configuration
│   ├── session-config.ts            # Session timeout configuration
│   ├── session-utils.ts             # Session management utilities
│   ├── dbsc.ts                      # DBSC protocol implementation
│   ├── dbsc-config.ts               # DBSC configuration
│   ├── demo-config.ts               # Demo data configuration
│   ├── cookie-utils.ts              # Cookie management utilities
│   ├── api-utils.ts                 # API helper functions
│   ├── api-service.ts               # API service layer
│   ├── form-utils.ts                # Form handling utilities
│   ├── validation-schemas.ts        # Input validation schemas
│   ├── error-utils.ts               # Error handling utilities
│   ├── constants.ts                 # Application constants
│   └── types.ts                     # TypeScript type definitions
```

## API Endpoints

### Authentication
- `POST /api/register` - User registration
- `POST /api/login` - Password authentication
- `POST /api/webauthn/register/*` - WebAuthn registration
- `POST /api/webauthn/authenticate/*` - WebAuthn authentication

### Session Management
- `GET /api/session-config` - Session configuration
- `POST /api/verify-session` - Session validation

### Account Management
- `POST /api/change-password` - Password updates
- `POST /api/user/delete` - Account deletion
- `GET /api/users` - User listing
- `POST /api/storage/initialize` - Storage initialization/reset

### DBSC Support
- `POST /api/dbsc/registration` - DBSC token registration
- `POST /api/dbsc/refresh` - DBSC session refresh

### Configuration
- `GET /api/session-config` - Session timeout configuration
- `GET /api/webauthn/config` - WebAuthn client configuration

## Development Notes

### Security Considerations
- **Demo Environment**: Uses JSON file storage for persistence (not production-ready)
- **Session Management**: 30-second expiration for demonstration
- **Cookie Settings**: httpOnly disabled for client access in demo
- **CORS**: Configured for localhost development
- **Storage Files**: Created in `storage/` directory (users.json, sessions.json, etc.)

### Browser Compatibility
- **WebAuthn**: Requires modern browsers with WebAuthn support
- **Immediate Mediation**: Chrome Canary with experimental flag
- **Passkey**: Platform-specific authenticator support

## Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run start    # Build and start production server
npm run lint     # Run ESLint
```

## Contributing

This is a demonstration project for authentication methods. See [CLAUDE.md](./CLAUDE.md) for detailed development guidelines and architecture notes.

## License

MIT License - See project for educational and demonstration purposes.