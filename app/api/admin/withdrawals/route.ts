import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

// Get all withdrawal requests (admin only)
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

    // Verify admin
    const admin = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    if (!admin || admin.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const url = new URL(req.url);
    const status = url.searchParams.get('status');

    const withdrawals = await prisma.withdrawalRequest.findMany({
      where: status ? { status: status as any } : undefined,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ withdrawals });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    return NextResponse.json({ error: 'Failed to get withdrawals' }, { status: 500 });
  }
}

// Process withdrawal request (approve/reject)
export async function PATCH(req: NextRequest) {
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

    // Verify admin
    const admin = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    if (!admin || admin.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const { id, action, notes } = body;

    if (!id || !['approve', 'reject', 'complete'].includes(action)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const withdrawal = await prisma.withdrawalRequest.findUnique({
      where: { id },
      include: { user: { include: { wallet: true } } }
    });

    if (!withdrawal) {
      return NextResponse.json({ error: 'Withdrawal not found' }, { status: 404 });
    }

    if (withdrawal.status !== 'PENDING' && action !== 'complete') {
      return NextResponse.json({ error: 'Withdrawal already processed' }, { status: 400 });
    }

    if (action === 'approve') {
      await prisma.withdrawalRequest.update({
        where: { id },
        data: { 
          status: 'APPROVED',
          notes: notes || undefined
        }
      });

      return NextResponse.json({ success: true, message: 'Withdrawal approved' });
    }

    if (action === 'complete') {
      if (withdrawal.status !== 'APPROVED') {
        return NextResponse.json({ error: 'Must be approved first' }, { status: 400 });
      }

      await prisma.$transaction([
        prisma.withdrawalRequest.update({
          where: { id },
          data: { 
            status: 'COMPLETED',
            processedAt: new Date()
          }
        }),
        prisma.ambassadorWallet.update({
          where: { userId: withdrawal.userId },
          data: {
            totalWithdrawn: { increment: withdrawal.amount }
          }
        })
      ]);

      return NextResponse.json({ success: true, message: 'Withdrawal completed' });
    }

    if (action === 'reject') {
      // Refund balance on rejection
      await prisma.$transaction([
        prisma.withdrawalRequest.update({
          where: { id },
          data: { 
            status: 'REJECTED',
            notes: notes || undefined
          }
        }),
        prisma.ambassadorWallet.update({
          where: { userId: withdrawal.userId },
          data: {
            balance: { increment: withdrawal.amount }
          }
        })
      ]);

      return NextResponse.json({ success: true, message: 'Withdrawal rejected, balance refunded' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Process withdrawal error:', error);
    return NextResponse.json({ error: 'Failed to process withdrawal' }, { status: 500 });
  }
}
