// Authentication utility functions

export interface User {
  id: string;
  name: string;
  email: string;
  photo: string;
  emailVerified: boolean;
  createdAt?: string;
  lastLogin?: string;
  bio?: string;
  phone?: string;
  website?: string;
}

export interface AuthResponse {
  success: boolean;
  user: User;
  sessionToken: string;
  requiresVerification?: boolean;
}

export interface SignUpData {
  email: string;
  password: string;
  name: string;
}

export interface SignInData {
  email: string;
  password: string;
}

// Email verification
export async function sendVerificationEmail(email: string): Promise<boolean> {
  const response = await fetch('/api/auth/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'send',
      email: email,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to send verification email');
  }

  return true;
}

// Verify email with code
export async function verifyEmail(email: string, code: string): Promise<boolean> {
  const response = await fetch('/api/auth/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      action: 'verify',
      email: email,
      code: code,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Email verification failed');
  }

  return true;
}

// Sign up with email and password
export async function signUpWithEmail(data: SignUpData): Promise<AuthResponse> {
  const response = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Sign up failed');
  }

  return response.json();
}

// Sign in with email and password
export async function signInWithEmail(data: SignInData): Promise<AuthResponse> {
  const response = await fetch('/api/auth/signin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Sign in failed');
  }

  return response.json();
}

// Email authentication (legacy - for backward compatibility)
export async function authenticateWithEmail(email: string): Promise<AuthResponse> {
  const response = await fetch('/api/auth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'email',
      email: email,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Authentication failed');
  }

  return response.json();
}

// Google OAuth authentication
export async function authenticateWithGoogle(token: string): Promise<AuthResponse> {
  const response = await fetch('/api/auth', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'google',
      googleToken: token,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Google authentication failed');
  }

  return response.json();
}

// Get Google OAuth URL
export async function getGoogleAuthUrl(): Promise<string> {
  const response = await fetch('/api/auth?type=google-url');
  
  if (!response.ok) {
    throw new Error('Failed to get Google auth URL');
  }

  const data = await response.json();
  return data.authUrl;
}

// Store user session
export function storeUserSession(user: User, sessionToken: string): void {
  sessionStorage.setItem('user', JSON.stringify(user));
  sessionStorage.setItem('sessionToken', sessionToken);
  // Notify listeners (other components) that the user has been updated
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('userUpdated', { detail: user }));
    } catch {
      // no-op
    }
  }
}

// Get current user session
export function getCurrentUser(): User | null {
  const user = sessionStorage.getItem('user');
  
  if (!user) {
    return null;
  }

  return JSON.parse(user);
}

// Setup new user profile
export function setupNewUserProfile(user: User): void {
  const userWithDefaults = {
    ...user,
    bio: user.bio || '',
    phone: user.phone || '',
    website: user.website || '',
    createdAt: user.createdAt || new Date().toISOString(),
    lastLogin: new Date().toISOString(),
  };
  
  sessionStorage.setItem('user', JSON.stringify(userWithDefaults));
  sessionStorage.setItem('isNewUser', 'true');
}

// Check if user is new
export function isNewUser(): boolean {
  return sessionStorage.getItem('isNewUser') === 'true';
}

// Mark user as not new anymore
export function markUserAsNotNew(): void {
  sessionStorage.removeItem('isNewUser');
}

// Clear user session
export function clearUserSession(): void {
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('sessionToken');
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return getCurrentUser() !== null;
}

// Get session token
export function getSessionToken(): string | null {
  return sessionStorage.getItem('sessionToken');
}

// Check if user's email is verified
export function isEmailVerified(): boolean {
  const user = getCurrentUser();
  return user?.emailVerified || false;
}
