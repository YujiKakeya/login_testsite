# Login Test Site

A comprehensive authentication demonstration platform built with Next.js 15, showcasing various modern login methods including traditional passwords, WebAuthn passkeys, and Chrome's Immediate Mediation feature.

## Features

### Authentication Methods
- **ID/Password Registration & Login** - Traditional username/password authentication
- **Passkey Registration & Login** - Modern WebAuthn-based passwordless authentication  
- **Immediate Login** - Chrome's Immediate Mediation for instant sign-in
- **DBSC Integration** - Device-bound session credentials support

### Security Features
- **Session Management** - Configurable timeout (default: 30 seconds for demo)
- **Cookie-based Authentication** - Client-accessible cookies for demonstration
- **Account Management** - Password changes and account deletion
- **WebAuthn Support** - Native navigator.credentials API implementation

### Technical Stack
- **Next.js 15** with App Router
- **React 19** with TypeScript
- **Material-UI v7** for modern UI components
- **Tailwind CSS v4** for styling
- **In-memory Storage** for demo purposes

## Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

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

### Environment Configuration

Create `.env.local` with the following variables:

```bash
# WebAuthn Configuration
WEBAUTHN_RP_NAME="Login Test Site"
WEBAUTHN_RP_ID="localhost"
WEBAUTHN_ORIGIN="http://localhost:3000"

# Session Configuration (optional)
SESSION_TIMEOUT_SECONDS=30
```

## Usage

### Demo Flow
1. **Register** an account using either ID/Password or Passkeys
2. **Login** using various authentication methods
3. **Access User Dashboard** to view session information
4. **Manage Account** - change password or delete account
5. **Test Immediate Login** (requires Chrome Canary with flag enabled)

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
│   ├── api/                    # Backend API routes
│   ├── login/                  # Login pages (password, passkeys, immediate, DBSC)
│   ├── register/              # Registration pages  
│   ├── user/                  # Protected user dashboard
│   ├── users/                 # User list page
│   └── change-password/       # Password change functionality
├── lib/
│   ├── auth.ts               # Password hashing utilities
│   ├── storage.ts            # In-memory user/session storage
│   ├── webauthn-utils.ts     # WebAuthn helper functions
│   ├── webauthn-config.ts    # WebAuthn configuration
│   ├── session-config.ts     # Session timeout configuration
│   └── dbsc.ts              # DBSC protocol implementation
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

### DBSC Support
- `POST /api/dbsc` - DBSC login
- `POST /api/dbsc/registration` - DBSC registration
- `POST /api/dbsc/refresh` - Session refresh

## Development Notes

### Security Considerations
- **Demo Environment**: Uses in-memory storage (not production-ready)
- **Session Management**: 30-second expiration for demonstration
- **Cookie Settings**: httpOnly disabled for client access in demo
- **CORS**: Configured for localhost development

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