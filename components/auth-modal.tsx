"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import { X, Eye, EyeOff, Mail, Lock, User, CheckCircle } from 'lucide-react';
import { 
  signUpWithEmail, 
  signInWithEmail, 
  sendVerificationEmail, 
  verifyEmail, 
  getGoogleAuthUrl, 
  storeUserSession, 
  User as UserType 
} from '@/lib/auth';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (user: UserType) => void;
}

type AuthMode = 'signin' | 'signup' | 'verify';

export default function AuthModal({ isOpen, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pendingUser, setPendingUser] = useState<UserType | null>(null);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setName('');
    setVerificationCode('');
    setError('');
    setSuccess('');
    setPendingUser(null);
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      // Get Google OAuth URL
      const authUrl = await getGoogleAuthUrl();
      
      // Open Google OAuth popup
      const popup = window.open(authUrl, 'google-oauth', 'width=500,height=600');
      
      // Listen for message from popup
      const handleMessage = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'GOOGLE_OAUTH_SUCCESS') {
          const { user, sessionToken } = event.data;
          
          // Store user session
          storeUserSession(user, sessionToken);
          
          // Close popup
          if (popup) popup.close();
          
          // Call the callback
          onAuthenticated(user);
          
          // Remove event listener
          window.removeEventListener('message', handleMessage);
        }
      };
      
      window.addEventListener('message', handleMessage);
      
    } catch (error) {
      console.error('Google sign-in error:', error);
      setError('Failed to start Google authentication');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (!email || !password || !name) {
      setError('Please fill in all fields');
      return;
    }
    
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }
    
    try {
      setIsLoading(true);
      setError('');
      
      const response = await signUpWithEmail({ email, password, name });
      
      if (response.requiresVerification) {
        setPendingUser(response.user);
        setMode('verify');
        setSuccess('Account created! Please check your email for verification code.');
      } else {
        // Store user session
        storeUserSession(response.user, response.sessionToken);
        
        // Call the callback
        onAuthenticated(response.user);
      }
    } catch (error) {
      console.error('Sign up error:', error);
      setError(error instanceof Error ? error.message : 'Sign up failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async () => {
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    try {
      setIsLoading(true);
      setError('');
      
      const response = await signInWithEmail({ email, password });
      
      // Store user session
      storeUserSession(response.user, response.sessionToken);
      
      // Call the callback
      onAuthenticated(response.user);
    } catch (error) {
      console.error('Sign in error:', error);
      setError(error instanceof Error ? error.message : 'Sign in failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendVerificationCode = async () => {
    if (!email) {
      setError('Email is required');
      return;
    }
    
    try {
      setIsLoading(true);
      setError('');
      
      await sendVerificationEmail(email);
      setSuccess('Verification code sent! Please check your email.');
    } catch (error) {
      console.error('Send verification code error:', error);
      setError(error instanceof Error ? error.message : 'Failed to send verification code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!verificationCode) {
      setError('Please enter the verification code');
      return;
    }
    
    try {
      setIsLoading(true);
      setError('');
      
      await verifyEmail(email, verificationCode);
      
      if (pendingUser) {
        // Update user to verified
        const verifiedUser = { ...pendingUser, emailVerified: true };
        
        // Store user session
        storeUserSession(verifiedUser, 'verified_' + Date.now());
        
        // Call the callback
        onAuthenticated(verifiedUser);
      }
    } catch (error) {
      console.error('Email verification error:', error);
      setError(error instanceof Error ? error.message : 'Email verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const switchToSignIn = () => {
    setMode('signin');
    resetForm();
  };

  const switchToSignUp = () => {
    setMode('signup');
    resetForm();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-[#1D1D1D] rounded-3xl p-8 max-w-md w-full relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white">
          <X size={24} />
        </button>

        <div className="flex justify-center mb-6">
          <div className="w-12 h-12 rounded-full flex items-center justify-center">
            <Image src="/images/logo.png" alt="FLORA Logo" width={32} height={32} className="w-12 h-12" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-white text-center mb-2">
          {mode === 'signin' && 'Welcome back'}
          {mode === 'signup' && 'Create your account'}
          {mode === 'verify' && 'Verify your email'}
        </h2>
        
        <p className="text-gray-400 text-center mb-8">
          {mode === 'signin' && 'Sign in to your account'}
          {mode === 'signup' && 'Sign up to get started'}
          {mode === 'verify' && 'Enter the code sent to your email'}
        </p>
        
        {error && (
          <div className="mb-6 p-3 bg-red-900/30 border border-red-800/50 rounded-lg">
            <p className="text-red-400 text-sm text-center">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 p-3 bg-green-900/30 border border-green-800/50 rounded-lg">
            <p className="text-green-400 text-sm text-center">{success}</p>
          </div>
        )}

        {mode === 'verify' ? (
          // Email verification mode
          <div className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-gray-300 text-sm">
                We sent a verification code to <span className="text-white font-medium">{email}</span>
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Enter verification code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="w-full bg-[#2E2E2E] text-white py-3 px-4 rounded-lg focus:border-blue-500 focus:outline-none text-center text-lg tracking-widest"
                  maxLength={6}
                />
              </div>
              
              <button
                onClick={handleVerifyEmail}
                disabled={isLoading || !verificationCode}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Verifying...' : 'Verify Email'}
              </button>
              
              <button
                onClick={handleSendVerificationCode}
                disabled={isLoading}
                className="w-full bg-gray-800 text-white py-3 px-4 rounded-lg font-medium hover:bg-gray-700 transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Sending...' : 'Resend Code'}
              </button>
            </div>
            
            <div className="text-center mt-4">
              <button
                onClick={switchToSignIn}
                className="text-blue-400 hover:text-blue-300 text-sm"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        ) : (
          // Sign in/Sign up mode
          <>
            <div className="space-y-3 mb-6">
              <button
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full bg-white text-black py-3 px-4 rounded-lg font-medium hover:bg-gray-100 transition-colors disabled:opacity-50 flex items-center justify-center space-x-3"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>

            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-gray-900 text-gray-400">OR</span>
              </div>
            </div>

            <div className="space-y-4">
              {mode === 'signup' && (
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#2E2E2E] text-white py-3 pl-10 pr-4 rounded-lg focus:border-blue-500 focus:outline-none"
                    disabled={isLoading}
                  />
                </div>
              )}
              
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#2E2E2E] text-white py-3 pl-10 pr-4 rounded-lg focus:border-blue-500 focus:outline-none"
                  disabled={isLoading}
                />
              </div>
              
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#2E2E2E] text-white py-3 pl-10 pr-12 rounded-lg focus:border-blue-500 focus:outline-none"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              
              <button
                onClick={mode === 'signin' ? handleSignIn : handleSignUp}
                disabled={isLoading || !email || !password || (mode === 'signup' && !name)}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isLoading ? 'Processing...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </div>

            <div className="text-center mt-6">
              {mode === 'signin' ? (
                <p className="text-gray-400 text-sm">
                  Don't have an account?{' '}
                  <button
                    onClick={switchToSignUp}
                    className="text-blue-400 hover:text-blue-300 font-medium"
                  >
                    Sign up
                  </button>
                </p>
              ) : (
                <p className="text-gray-400 text-sm">
                  Already have an account?{' '}
                  <button
                    onClick={switchToSignIn}
                    className="text-blue-400 hover:text-blue-300 font-medium"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </>
        )}

        {isLoading && (
          <div className="mt-6 text-center">
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-gray-400 text-sm">
              {mode === 'verify' ? 'Verifying...' : 'Processing...'}
            </p>
          </div>
        )}

        <p className="text-xs text-gray-500 text-center mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}
