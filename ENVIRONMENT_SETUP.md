# Environment Setup Guide

## Google OAuth Configuration

To enable Google authentication, you need to set up Google OAuth credentials:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client IDs"
5. Set the application type to "Web application"
6. Add authorized redirect URIs:
   - For development: `http://localhost:3000/api/auth/google/callback`
   - For production: `https://yourdomain.com/api/auth/google/callback`

## Environment Variables

Create a `.env.local` file in your project root with the following variables:

```bash
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback

# In production, update the redirect URI to your domain
# GOOGLE_REDIRECT_URI=https://yourdomain.com/api/auth/google/callback

# Database Configuration (for production)
# DATABASE_URL=your_database_connection_string_here

# JWT Secret (for production)
# JWT_SECRET=your_jwt_secret_here

# Email Service Configuration (for production)
# SMTP_HOST=your_smtp_host
# SMTP_PORT=587
# SMTP_USER=your_smtp_username
# SMTP_PASS=your_smtp_password
```

## Features Implemented

### Authentication System
- ✅ Separate Sign In and Sign Up flows
- ✅ Email and password authentication
- ✅ Google OAuth integration
- ✅ Email verification for new accounts
- ✅ Password hashing with bcrypt
- ✅ Session management

### User Management
- ✅ User creation and storage
- ✅ Email verification workflow
- ✅ Password-based authentication
- ✅ Google OAuth user creation
- ✅ Last login tracking

### Security Features
- ✅ Password validation (minimum 6 characters)
- ✅ Email verification required for password login
- ✅ Secure password hashing
- ✅ Session token generation
- ✅ Verification code expiration (10 minutes)

## Testing the System

1. **Sign Up Flow:**
   - Click "Sign up" in the auth modal
   - Enter name, email, and password
   - Check console for verification code
   - Enter verification code to complete signup

2. **Sign In Flow:**
   - Click "Sign in" in the auth modal
   - Enter email and password
   - Must have verified email to sign in

3. **Google OAuth:**
   - Click "Continue with Google"
   - Complete Google authentication
   - User is automatically created and verified

4. **Email Verification:**
   - New users receive verification code
   - Code expires in 10 minutes
   - Can request new code if needed

## Production Considerations

- Replace in-memory database with PostgreSQL/MongoDB
- Implement proper JWT tokens instead of simple strings
- Set up email service for verification codes
- Add rate limiting for auth endpoints
- Implement proper error logging
- Add CSRF protection
- Set up HTTPS in production
