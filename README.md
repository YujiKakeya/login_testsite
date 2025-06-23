# Login Test Site

An authentication test site where you can try Passwords, Passkeys, Conditional login, and Immediate login.  
You can also test seamless Passkey generation, Device-bound Session Credentials, and Passkey deletion via SignalAPI.

## Warning

- This login test site uses some configurations that are generally incorrect (for example, the HTTPOnly attribute of cookies is disabled). Therefore, never migrate this code as-is to a production environment.

## Prerequisites (Server Side)

- Node.js 18+
- npm or yarn

Or  

- Docker (optional, for containerized deployment)

## Prerequisites (Browser Side)

- Google Chrome Canary (with the following chrome://flags enabled)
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

### Installation

#### Option 1: Local Execution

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

#### Option 2: Docker Execution

1. Clone the repository
2. Run with Docker Compose:

```bash
docker-compose up
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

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

## Project Structure

```
src/
├── app/
│   ├── api/                          # Backend API routes
│   │   ├── change-password/          # Password change API
│   │   │   └── route.ts             # POST handler for password updates
│   │   ├── dbsc/                     # DBSC protocol endpoints
│   │   │   ├── refresh/route.ts     # DBSC session refresh
│   │   │   └── registration/route.ts # DBSC token registration
│   │   ├── login/                    # Password-based authentication
│   │   │   └── route.ts             # POST handler for login
│   │   ├── register/                 # User registration
│   │   │   └── route.ts             # POST handler for registration
│   │   ├── session-config/           # Session configuration API
│   │   │   └── route.ts             # GET handler for session config
│   │   ├── storage/                  # Storage management
│   │   │   └── initialize/route.ts  # Storage initialization/reset
│   │   ├── user/                     # User management
│   │   │   └── delete/route.ts      # DELETE handler for user removal
│   │   ├── users/                    # User listing
│   │   │   └── route.ts             # GET handler for all users
│   │   └── webauthn/                 # WebAuthn endpoints
│   │       ├── authenticate/         # Passkey authentication
│   │       │   ├── begin/route.ts   # Start authentication ceremony
│   │       │   └── verify/route.ts  # Verify authentication response
│   │       ├── config/               # WebAuthn configuration
│   │       │   └── route.ts         # GET WebAuthn client config
│   │       └── register/             # Passkey registration
│   │           ├── begin/route.ts   # Start registration ceremony
│   │           └── verify/route.ts  # Verify registration response
│   ├── change-password/              # Password change page
│   │   └── page.tsx                 # Change password form
│   ├── components/                   # Reusable UI components
│   │   ├── ThemeToggle.tsx          # Dark/light theme toggle
│   │   └── common/                   # Common UI components
│   │       ├── AuthCard.tsx         # Authentication card wrapper
│   │       ├── FormContainer.tsx    # Form layout container
│   │       ├── LoadingButton.tsx    # Button with loading state
│   │       ├── MessageAlert.tsx     # Message/error display
│   │       └── index.ts             # Component exports
│   ├── contexts/                     # React contexts
│   │   └── ThemeContext.tsx         # Theme state management
│   ├── login/                        # Login pages
│   │   ├── conditional_ui_login/     # Conditional UI mediation
│   │   │   └── page.tsx             # Conditional login implementation
│   │   ├── immediate_login/          # Immediate mediation
│   │   │   └── page.tsx             # Immediate login (Chrome Canary)
│   │   ├── passkey/                  # Passkey login
│   │   │   └── page.tsx             # WebAuthn authentication
│   │   ├── password/                 # Password login
│   │   │   └── page.tsx             # Traditional login form
│   │   └── password_conditional_create/ # Password + conditional passkey
│   │       └── page.tsx             # Login with optional passkey creation
│   ├── register/                     # Registration pages
│   │   ├── passkey/                  # Passkey registration
│   │   │   └── page.tsx             # WebAuthn registration
│   │   └── password/                 # Password registration
│   │       └── page.tsx             # Traditional registration form
│   ├── user/                         # Protected user dashboard
│   │   └── page.tsx                 # User profile and session info
│   ├── users/                        # User management page
│   │   └── page.tsx                 # User listing and management
│   ├── ThemeWrapper.tsx             # Material-UI theme provider with timer
│   ├── globals.css                  # Global styles
│   ├── layout.tsx                   # Root layout with theme wrapper
│   ├── page.tsx                     # Homepage with authentication menu
│   └── theme.ts                     # Material-UI theme configuration
├── lib/
│   ├── hooks/                        # Custom React hooks
│   │   └── use-api.ts               # API request hook
│   ├── api-service.ts               # API service layer for client requests
│   ├── api-utils.ts                 # API helper functions for server
│   ├── auth.ts                      # Password hashing and authentication
│   ├── constants.ts                 # Application constants and error messages
│   ├── cookie-utils.ts              # Cookie management utilities
│   ├── dbsc.ts                      # DBSC protocol implementation
│   ├── dbsc-config.ts               # DBSC configuration and environment
│   ├── demo-config.ts               # Demo data configuration
│   ├── error-utils.ts               # Error handling utilities
│   ├── form-utils.ts                # Form handling and validation
│   ├── session-config.ts            # Session timeout configuration
│   ├── session-utils.ts             # Session management utilities
│   ├── storage.ts                   # JSON file-based user/session storage
│   ├── types.ts                     # TypeScript type definitions
│   ├── validation-schemas.ts        # Input validation schemas
│   ├── webauthn-config.ts           # WebAuthn configuration
│   └── webauthn-utils.ts            # WebAuthn helper functions
└── storage/                          # JSON data files (auto-generated)
    ├── users.json                   # User account data
    ├── sessions.json                # Active sessions
    └── challenges.json              # WebAuthn challenges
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
# Development
npm run dev              # Start development server

# Production
npm run build            # Build for production
npm run start            # Start production server

# Code Quality
npm run lint             # Run ESLint

# Testing
npm run test             # Run all tests
npm run test:unit        # Run unit tests only
npm run test:integration # Run integration tests only
npm run test:api         # Run API tests only
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Run tests with coverage report
npm run test:ci          # Run tests for CI/CD
```

## License

MIT License - See project for educational and demonstration purposes.