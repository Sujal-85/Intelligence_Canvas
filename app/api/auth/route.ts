import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import connectDB from '@/lib/database';
import User from '@/models/User';

// Google OAuth configuration
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/auth/google/callback';

// Initialize Google OAuth2 client
const oauth2Client = new google.auth.OAuth2(
  googleClientId,
  googleClientSecret,
  redirectUri
);

export async function POST(request: NextRequest) {
  await connectDB();
  try {
    const body = await request.json();
    const { type, email, googleToken } = body;

    if (type === 'email') {
      // Email authentication (legacy - for backward compatibility)
      if (!email) {
        return NextResponse.json({ error: 'Email is required' }, { status: 400 });
      }

      // Check if user exists, if not create new user
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({
          name: email.split('@')[0],
          email: email,
          photo: `https://ui-avatars.com/api/?name=${encodeURIComponent(email.split('@')[0])}&background=random&color=fff&size=150`,
          emailVerified: false
        });
      }

      // Generate session token (in production, use JWT)
      const sessionToken = `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          photo: user.photo,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt
        },
        sessionToken,
        requiresVerification: !user.emailVerified
      });

    } else if (type === 'google') {
      // Google OAuth authentication
      if (!googleToken) {
        return NextResponse.json({ error: 'Google token is required' }, { status: 400 });
      }

      try {
        // Verify Google token and get user info
        oauth2Client.setCredentials({ access_token: googleToken });
        const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
        const userInfo = await oauth2.userinfo.get();

        if (!userInfo.data.email) {
          return NextResponse.json({ error: 'Invalid Google token' }, { status: 400 });
        }

        // Check if user exists, if not create new user
        let user = await User.findOne({ email: userInfo.data.email });
        if (!user) {
          user = await User.create({
            name: userInfo.data.name || userInfo.data.email.split('@')[0],
            email: userInfo.data.email,
            photo: userInfo.data.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(userInfo.data.name || userInfo.data.email.split('@')[0])}&background=random&color=fff&size=150`,
            emailVerified: true // Google accounts are pre-verified
          });
        } else {
          // Update last login for existing user
          user = await User.findOneAndUpdate({ email: userInfo.data.email }, { lastLogin: new Date() }, { new: true });
        }

        // Generate session token
        const sessionToken = `google_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        return NextResponse.json({
          success: true,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            photo: user.photo,
            emailVerified: user.emailVerified,
            createdAt: user.createdAt,
            lastLogin: user.lastLogin
          },
          sessionToken
        });

      } catch (error) {
        console.error('Google OAuth error:', error);
        return NextResponse.json({ error: 'Invalid Google token' }, { status: 400 });
      }
    }

    return NextResponse.json({ error: 'Invalid authentication type' }, { status: 400 });

  } catch (error) {
    console.error('Authentication error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Google OAuth URL generation
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');

  if (type === 'google-url') {
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',  // Force consent screen to ensure we get refresh token
      scope: [
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/userinfo.email',
        'profile',
        'email'
      ]
    });

    return NextResponse.json({ authUrl });
  }

  return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
}
