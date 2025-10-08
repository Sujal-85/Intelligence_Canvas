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

export async function GET(request: NextRequest) {
  await connectDB();
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');

    if (!code) {
      return NextResponse.json({ error: 'Authorization code not found' }, { status: 400 });
    }

    // Exchange authorization code for access token
    const { tokens } = await oauth2Client.getToken(code);
    
    if (!tokens.access_token) {
      return NextResponse.json({ error: 'Failed to get access token' }, { status: 400 });
    }

    // Get user info using the access token
    oauth2Client.setCredentials({ access_token: tokens.access_token });
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    if (!userInfo.data.email) {
      return NextResponse.json({ error: 'Failed to get user info' }, { status: 400 });
    }

    // Check if user exists, if not create new user
    const email = userInfo.data.email;
    const profileImage = userInfo.data.picture 
      ? userInfo.data.picture.replace('/s96-c/', '/s400-c/') // Upgrade to higher resolution
      : `https://ui-avatars.com/api/?name=${encodeURIComponent(userInfo.data.name || email.split('@')[0])}&background=random&color=fff&size=400`;

    let user = await User.findOne({ email });
    const nameToUse = userInfo.data.name || user?.name || email.split('@')[0];

    if (!user) {
      // Create new user
      user = await User.create({
        name: nameToUse,
        email,
        photo: profileImage,
        emailVerified: true, // Google accounts are pre-verified
        lastLogin: new Date(),
      });
    } else {
      // Update existing user with latest info
      user = await User.findOneAndUpdate(
        { email },
        {
          lastLogin: new Date(),
          photo: profileImage, // Always update photo to get latest version
          name: nameToUse, // Update name if provided
        },
        { new: true }
      );
    }

    // Generate session token
    const sessionToken = `google_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create HTML page that sends message to parent window and closes itself
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Authentication Successful</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              margin: 0;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
            }
            .container {
              text-align: center;
              padding: 2rem;
            }
            .spinner {
              border: 3px solid rgba(255,255,255,0.3);
              border-radius: 50%;
              border-top: 3px solid white;
              width: 40px;
              height: 40px;
              animation: spin 1s linear infinite;
              margin: 0 auto 1rem;
            }
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="spinner"></div>
            <h2>Authentication Successful!</h2>
            <p>You will be redirected shortly...</p>
          </div>
          <script>
            // Send message to parent window
            if (window.opener) {
              window.opener.postMessage({
                type: 'GOOGLE_OAUTH_SUCCESS',
                user: ${JSON.stringify({
                  id: user.id,
                  name: user.name,
                  email: user.email,
                  photo: user.photo,
                  emailVerified: user.emailVerified,
                  createdAt: user.createdAt,
                  lastLogin: user.lastLogin
                })},
                sessionToken: '${sessionToken}'
              }, window.location.origin);
              
              // Close popup after a short delay
              setTimeout(() => {
                window.close();
              }, 1000);
            } else {
              // If no opener, redirect to main page
              window.location.href = '/';
            }
          </script>
        </body>
      </html>
    `;

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html',
      },
    });

  } catch (error) {
    console.error('Google OAuth callback error:', error);
    
    // Return error page
    const errorHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Authentication Failed</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              margin: 0;
              background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
              color: white;
            }
            .container {
              text-align: center;
              padding: 2rem;
            }
            .error-icon {
              font-size: 4rem;
              margin-bottom: 1rem;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="error-icon">❌</div>
            <h2>Authentication Failed</h2>
            <p>Something went wrong during authentication.</p>
            <p>Please try again or contact support.</p>
            <button onclick="window.close()" style="margin-top: 1rem; padding: 0.5rem 1rem; border: none; border-radius: 5px; background: white; color: #ee5a24; cursor: pointer;">
              Close
            </button>
          </div>
        </body>
      </html>
    `;

    return new NextResponse(errorHtml, {
      headers: {
        'Content-Type': 'text/html',
      },
    });
  }
}
