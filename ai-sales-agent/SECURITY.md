# Security Policy — AI Sales Agent

## Authentication & Session Management

- **Password hashing**: bcrypt with 12 salt rounds
- **Session tokens**: JWT signed with HS256, stored in httpOnly cookies
- **Cookie flags**: `httpOnly`, `secure` (production), `sameSite: strict`
- **Token expiry**: 24 hours
- **No public registration**: Admin accounts are seed-only
- **User enumeration prevention**: Login errors use generic "Invalid email or password" message
- **Brute-force protection**: Auth endpoints rate-limited to 10 attempts per 15 minutes

## Input Validation & Sanitization

- **Schema validation**: All API inputs validated with Zod before processing
- **Deep sanitization**: All request bodies, query params, and URL params are recursively sanitized to strip HTML tags, script injection, and phishing payloads (`sanitize-html`)
- **Body size limits**: JSON payloads limited to 10KB
- **Prepared queries**: All database operations use Prisma ORM (parameterized queries, no raw SQL)

## HTTP Security Headers (Helmet)

- **Content-Security-Policy**: Restricts script/style/image sources to 'self'
- **Strict-Transport-Security**: HSTS with 1-year max-age
- **X-Frame-Options**: DENY (prevents clickjacking)
- **X-Content-Type-Options**: nosniff
- **X-XSS-Protection**: Enabled
- **Referrer-Policy**: strict-origin-when-cross-origin

## CORS Policy

- Origins locked to specific configured values (default: `http://localhost:3000`)
- Credentials enabled for cookie-based auth
- Only GET, POST, PATCH, DELETE, OPTIONS allowed
- Pre-flight caching: 24 hours

## Rate Limiting

- **Global**: 100 requests per 15-minute window per IP
- **Auth endpoints**: 10 requests per 15-minute window per IP
- Standard rate limit headers returned to clients

## AI & Prompt Safety

- **Backend-enforced business rules**: The negotiation engine makes all pricing decisions. The AI only generates natural language responses based on the backend's structured decision.
- **No prompt injection bypass**: Even if the AI model is manipulated via prompt injection, the backend pricing rules cannot be circumvented — floor prices, escalation logic, and deal acceptance are computed independently of AI output.
- **API keys backend-only**: OpenAI keys and all secrets are stored in server environment variables only. Never exposed to the frontend.
- **Prompt templates**: Kept in backend service layer, not configurable from frontend.

## Audit & Logging

- **Audit log**: All critical actions logged to database (admin login/logout, product CRUD, conversations, offers, escalations, lead status changes)
- **Request logging**: All HTTP requests logged with method, URL, status, duration, and IP
- **Error logging**: Separate error log files with stack traces (never exposed to clients)
- **Log rotation**: Winston file transports with 5MB max size, 5 file rotation

## Error Handling

- **No stack trace leakage**: Production mode returns generic error messages
- **Typed error classes**: `AppError` hierarchy with appropriate HTTP status codes
- **Centralized handler**: Single error handler catches all unhandled errors

## Data Protection

- **Minimal data collection**: Only name, phone, email, and location collected for leads
- **Soft deletes**: Products are deactivated, not hard-deleted
- **Timestamps**: All records include `createdAt` and `updatedAt`

## Future Webhook Security

- Channel adapter interfaces are designed to support webhook signature verification
- Placeholder structure for `MessengerAdapter`, `WhatsAppAdapter`, `InstagramAdapter`
- Signature verification middleware can be added per-adapter

## Environment Variable Security

- **Startup validation**: All required environment variables validated with Zod on server start
- **Fail-fast**: Server refuses to start with invalid or missing critical variables
- **No hardcoded credentials**: All secrets loaded from environment
- **`.env.example`** files provided with placeholder values
