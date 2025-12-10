import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

function generateReferralCode(userId: string): string {
  // Generate a unique 8-character referral code
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  // Add last 2 chars of userId for uniqueness
  return `RH${code}`;
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get('rh_token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as any;
    } catch (e) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Support tokens that include either `id` (used by signup) or `userId` (other routes)
    const userId = decoded?.id || decoded?.userId;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid token payload' }, { status: 401 });
    }

    // Check if user already is an ambassador
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isAmbassador: true, referralCode: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (user.isAmbassador) {
      return NextResponse.json({ 
        message: 'Already an ambassador',
        referralCode: user.referralCode 
      });
    }

    // Auto-approve: Generate referral code and make user an ambassador
    let referralCode = generateReferralCode(userId);
    
    // Ensure uniqueness
    let attempts = 0;
    while (attempts < 10) {
      const existing = await prisma.user.findUnique({
        where: { referralCode }
      });
      if (!existing) break;
      referralCode = generateReferralCode(userId);
      attempts++;
    }

    // Update user to ambassador and create wallet
    const [updatedUser] = await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          isAmbassador: true,
          ambassadorSince: new Date(),
          referralCode
        }
      }),
      prisma.ambassadorWallet.create({
        data: {
          userId,
          balance: 0,
          totalEarned: 0,
          totalWithdrawn: 0
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: 'You are now an ambassador!',
      referralCode: updatedUser.referralCode,
      ambassadorSince: updatedUser.ambassadorSince
    });
  } catch (error) {
    console.error('Ambassador apply error:', error);
    return NextResponse.json({ error: 'Failed to apply' }, { status: 500 });
  }
}
