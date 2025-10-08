import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/database';
import User from '@/models/User';
import VerificationCode from '@/models/VerificationCode';

export async function POST(request: NextRequest) {
  await connectDB();
  try {
    const { action, email, code } = await request.json();

    if (action === 'send') {
      // Send verification code
      if (!email) {
        return NextResponse.json({ 
          error: 'Email is required' 
        }, { status: 400 });
      }

      // Check if user exists
      const user = await User.findOne({ email });
      if (!user) {
        return NextResponse.json({ 
          error: 'User not found' 
        }, { status: 404 });
      }

      // Generate new verification code
      const verificationCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await VerificationCode.findOneAndUpdate(
        { email },
        { code: verificationCode, expiresAt },
        { upsert: true, new: true }
      );

      // In production, send this code via email
      console.log(`Verification code for ${email}: ${verificationCode}`);

      return NextResponse.json({
        success: true,
        message: 'Verification code sent successfully'
      });

    } else if (action === 'verify') {
      // Verify email with code
      if (!email || !code) {
        return NextResponse.json({ 
          error: 'Email and verification code are required' 
        }, { status: 400 });
      }

      // Check if user exists
      const user = await User.findOne({ email });
      if (!user) {
        return NextResponse.json({ 
          error: 'User not found' 
        }, { status: 404 });
      }

      // Check verification code
      const record = await VerificationCode.findOne({ email });
      if (!record || record.code !== code || (record.expiresAt && record.expiresAt.getTime() < Date.now())) {
        return NextResponse.json({ 
          error: 'Invalid or expired verification code. Please request a new one.' 
        }, { status: 400 });
      }

      // Mark email as verified
      await User.findOneAndUpdate({ email }, { emailVerified: true });

      // Remove verification code
      await VerificationCode.deleteOne({ email });

      return NextResponse.json({
        success: true,
        message: 'Email verified successfully'
      });

    } else {
      return NextResponse.json({ 
        error: 'Invalid action' 
      }, { status: 400 });
    }

  } catch (error) {
    console.error('Email verification error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
