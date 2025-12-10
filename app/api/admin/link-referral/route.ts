import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { processAmbassadorCommission } from '@/lib/ambassador';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

// Admin endpoint to manually link a user to an ambassador and process commission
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

    const adminId = decoded?.id || decoded?.userId;
    
    // Verify admin
    const admin = await prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true }
    });

    if (!admin || admin.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const { userEmail, referralCode, reservationId } = body;

    if (!userEmail || !referralCode) {
      return NextResponse.json({ 
        error: 'userEmail and referralCode required',
        usage: 'POST with { userEmail, referralCode, reservationId (optional) }'
      }, { status: 400 });
    }

    // Find the user to link
    const user = await prisma.user.findUnique({
      where: { email: userEmail.toLowerCase() },
      select: { id: true, email: true, firstName: true, lastName: true, referredById: true }
    });

    if (!user) {
      return NextResponse.json({ error: `User ${userEmail} not found` }, { status: 404 });
    }

    // Find the ambassador by referral code
    const ambassador = await prisma.user.findUnique({
      where: { referralCode: referralCode.toUpperCase() },
      select: { id: true, email: true, firstName: true, lastName: true, isAmbassador: true }
    });

    if (!ambassador) {
      return NextResponse.json({ error: `Ambassador with code ${referralCode} not found` }, { status: 404 });
    }

    if (!ambassador.isAmbassador) {
      return NextResponse.json({ error: `User ${ambassador.email} is not an ambassador` }, { status: 400 });
    }

    // Check if already linked
    if (user.referredById === ambassador.id) {
      // Already linked, just process commission if reservationId provided
      if (reservationId) {
        const reservation = await prisma.reservation.findUnique({
          where: { id: reservationId },
          include: { listing: { select: { price: true } }, payments: { where: { status: 'PAID' } } }
        });

        if (reservation) {
          const amount = reservation.payments[0]?.amount || reservation.listing.price;
          const result = await processAmbassadorCommission(reservationId, amount);
          return NextResponse.json({
            message: 'User already linked to ambassador',
            commissionResult: result
          });
        }
      }

      return NextResponse.json({ message: 'User already linked to this ambassador' });
    }

    // Link user to ambassador
    await prisma.user.update({
      where: { id: user.id },
      data: { referredById: ambassador.id }
    });

    let commissionResult = null;

    // Process commission for reservation if provided
    if (reservationId) {
      const reservation = await prisma.reservation.findUnique({
        where: { id: reservationId },
        include: { listing: { select: { price: true } }, payments: { where: { status: 'PAID' } } }
      });

      if (reservation && reservation.paid) {
        const amount = reservation.payments[0]?.amount || reservation.listing.price;
        commissionResult = await processAmbassadorCommission(reservationId, amount);
      } else if (reservation && !reservation.paid) {
        commissionResult = { success: false, message: 'Reservation not marked as paid' };
      }
    }

    return NextResponse.json({
      success: true,
      message: `Linked ${user.email} to ambassador ${ambassador.email} (${referralCode})`,
      user: {
        id: user.id,
        email: user.email,
        name: `${user.firstName} ${user.lastName}`
      },
      ambassador: {
        id: ambassador.id,
        email: ambassador.email,
        name: `${ambassador.firstName} ${ambassador.lastName}`
      },
      commissionResult
    });
  } catch (error) {
    console.error('Link referral error:', error);
    return NextResponse.json({ error: 'Failed to link referral' }, { status: 500 });
  }
}
