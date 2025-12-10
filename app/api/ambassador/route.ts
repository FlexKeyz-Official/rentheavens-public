import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get('rh_token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let decoded: any;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as any;
    } catch {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const userId = decoded?.id || decoded?.userId;
    if (!userId) {
      return NextResponse.json({ error: 'Invalid token payload' }, { status: 401 });
    }

    // Get user ambassador status
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        isAmbassador: true,
        referralCode: true,
        ambassadorSince: true,
        wallet: true,
        referrals: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            createdAt: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (!user.isAmbassador) {
      return NextResponse.json({
        isAmbassador: false,
        message: 'Not an ambassador yet'
      });
    }

    // Get commissions
    const commissions = await prisma.commission.findMany({
      where: { ambassadorId: userId },
      include: {
        reservation: {
          select: {
            id: true,
            name: true,
            checkIn: true,
            listing: {
              select: {
                id: true,
                title: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Get withdrawal requests
    const withdrawalRequests = await prisma.withdrawalRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    // Build the referral link - direct to signup page
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || process.env.BASE_URL || 'http://localhost:3000';
    const referralLink = `${baseUrl}/auth/signup?ref=${user.referralCode}`;

    return NextResponse.json({
      isAmbassador: true,
      referralCode: user.referralCode,
      referralLink,
      ambassadorSince: user.ambassadorSince,
      wallet: user.wallet || { balance: 0, totalEarned: 0, totalWithdrawn: 0 },
      referrals: user.referrals,
      referralCount: user.referrals.length,
      commissions,
      withdrawalRequests
    });
  } catch (error) {
    console.error('Ambassador status error:', error);
    return NextResponse.json({ error: 'Failed to get status' }, { status: 500 });
  }
}
