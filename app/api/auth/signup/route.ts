import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/database';
import User from '@/models/User';
import VerificationCode from '@/models/VerificationCode';

export async function POST(request: NextRequest) {
  await connectDB();
  try {
    const { email, password, name } = await request.json();

    // Validation
    if (!email || !password || !name) {
      return NextResponse.json({ 
        error: 'Email, password, and name are required' 
      }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ 
        error: 'Password must be at least 6 characters long' 
      }, { status: 400 });
    }

    // Check if user already exists
    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json({ 
        error: 'User with this email already exists' 
      }, { status: 409 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const user = await User.create({
      name,
      email,
      photo: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=150`,
      emailVerified: false,
      password: hashedPassword,
      createdAt: new Date(),
      lastLogin: null,
    });

    // Generate verification code
    const verificationCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await VerificationCode.findOneAndUpdate(
      { email },
      { code: verificationCode, expiresAt },
      { upsert: true, new: true }
    );

    // In production, send this code via email
    console.log(`Verification code for ${email}: ${verificationCode}`);

    // Generate session token
    const sessionToken = `signup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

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
      requiresVerification: true
    });

  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
