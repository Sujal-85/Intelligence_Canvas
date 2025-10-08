# Lookover Workflow Canvas

A modern workflow canvas application with authentication and drag-and-drop functionality.

## Features

- 🔐 **Authentication System**: Google OAuth and email-based authentication
- 🎨 **Workflow Canvas**: Drag-and-drop workflow creation with React Flow
- 👤 **User Profiles**: User profile photos and session management
- 💾 **Local Storage**: Automatic saving and restoration of workflows
- 📱 **Responsive Design**: Works on desktop and mobile devices

## Setup

### 1. Install Dependencies

```bash
npm install
# or
pnpm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback

# For production, update the redirect URI to your domain
# GOOGLE_REDIRECT_URI=https://yourdomain.com/api/auth/google/callback
```

### 3. Google OAuth Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to "Credentials" and create an OAuth 2.0 Client ID
5. Add the following redirect URIs:
   - `http://localhost:3000/api/auth/google/callback` (for development)
   - `https://yourdomain.com/api/auth/google/callback` (for production)
6. Copy the Client ID and Client Secret to your `.env.local` file

### 4. Run the Development Server

```bash
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Authentication Flow

1. **Landing Page**: Users see the hero section with "Go to app" button
2. **Authentication Modal**: Clicking "Go to app" opens the auth modal
3. **Google OAuth**: Users can sign in with Google (redirects to Google)
4. **Email Authentication**: Users can sign in with email (creates account)
5. **Workflow Canvas**: After authentication, users access the workflow canvas
6. **User Profile**: User's profile photo appears in the top-right corner

## API Routes

- `POST /api/auth` - Handle email and Google token authentication
- `GET /api/auth?type=google-url` - Get Google OAuth URL
- `GET /api/auth/google/callback` - Handle Google OAuth callback

## File Structure

```
├── app/
│   ├── api/auth/
│   │   ├── route.ts              # Main auth API
│   │   └── google/callback/
│   │       └── route.ts          # Google OAuth callback
│   ├── workflow/
│   │   └── page.tsx              # Workflow canvas page
│   ├── layout.tsx
│   └── page.tsx                  # Landing page
├── components/
│   ├── auth-modal.tsx            # Authentication modal
│   ├── workflow-canvas.tsx       # Main workflow component
│   ├── sidebar.tsx               # Sidebar with tools
│   └── custom-node.tsx           # Custom node components
├── lib/
│   └── auth.ts                   # Authentication utilities
└── public/
    └── images/
        └── logo.png              # Application logo
```

## Technologies Used

- **Next.js 15** - React framework
- **React Flow** - Workflow canvas library
- **Google OAuth** - Authentication
- **Tailwind CSS** - Styling
- **TypeScript** - Type safety
- **Radix UI** - UI components

## Development

The application uses:
- **Mock Database**: In-memory user storage (replace with your database)
- **Session Management**: localStorage-based sessions (replace with secure sessions)
- **Error Handling**: Comprehensive error handling and user feedback

## Production Considerations

1. **Database**: Replace the mock user storage with a real database
2. **Session Management**: Implement secure session management (JWT, Redis, etc.)
3. **Security**: Add rate limiting, CSRF protection, and input validation
4. **Environment**: Update environment variables for production
5. **HTTPS**: Ensure all OAuth redirects use HTTPS in production
