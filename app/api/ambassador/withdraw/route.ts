import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

export async function POST(req: NextRequest) {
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

    // Get request body
    const body = await req.json();
    const { amount, bankName, accountNumber, accountName, notes } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });
    }

    if (!bankName || !accountNumber || !accountName) {
      return NextResponse.json({ error: 'Bank details required' }, { status: 400 });
    }

    // Check user is ambassador and has wallet
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { wallet: true }
    });

    if (!user || !user.isAmbassador) {
      return NextResponse.json({ error: 'Not an ambassador' }, { status: 403 });
    }

    if (!user.wallet) {
      return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
    }

    if (user.wallet.balance < amount) {
      return NextResponse.json({ error: 'Insufficient balance' }, { status: 400 });
    }

    // Check for pending withdrawal
    const pendingWithdrawal = await prisma.withdrawalRequest.findFirst({
      where: {
        userId,
        status: 'PENDING'
      }
    });

    if (pendingWithdrawal) {
      return NextResponse.json({ 
        error: 'You already have a pending withdrawal request' 
      }, { status: 400 });
    }

    // Create withdrawal request (deduct from balance immediately)
    const [withdrawalRequest] = await prisma.$transaction([
      prisma.withdrawalRequest.create({
        data: {
          userId,
          amount,
          bankName,
          accountNumber,
          accountName,
          notes,
          status: 'PENDING'
        }
      }),
      prisma.ambassadorWallet.update({
        where: { userId },
        data: {
          balance: { decrement: amount }
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: 'Withdrawal request submitted',
      withdrawalRequest
    });
  } catch (error) {
    console.error('Withdrawal request error:', error);
    return NextResponse.json({ error: 'Failed to submit request' }, { status: 500 });
  }
}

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

    const withdrawals = await prisma.withdrawalRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ withdrawals });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    return NextResponse.json({ error: 'Failed to get withdrawals' }, { status: 500 });
  }
}
