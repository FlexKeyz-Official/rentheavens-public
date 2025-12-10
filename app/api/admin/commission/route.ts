import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { processAmbassadorCommission } from '@/lib/ambassador';

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret';

// Debug endpoint to check reservation and manually process commission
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
    const reservationId = url.searchParams.get('reservationId');
    const userEmail = url.searchParams.get('userEmail');

    // If userEmail is provided, get all info about that user
    if (userEmail) {
      const user = await prisma.user.findUnique({
        where: { email: userEmail.toLowerCase() },
        include: {
          referredBy: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isAmbassador: true,
              referralCode: true
            }
          },
          reservations: {
            include: {
              referralCommission: true,
              payments: true,
              listing: {
                select: { id: true, title: true, price: true }
              }
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!user) {
        return NextResponse.json({ error: `User ${userEmail} not found` }, { status: 404 });
      }

      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          referredById: user.referredById,
          referrer: user.referredBy ? {
            id: user.referredBy.id,
            email: user.referredBy.email,
            name: `${user.referredBy.firstName} ${user.referredBy.lastName}`,
            isAmbassador: user.referredBy.isAmbassador,
            referralCode: user.referredBy.referralCode
          } : null
        },
        reservations: user.reservations.map((r: any) => ({
          id: r.id,
          paid: r.paid,
          listingTitle: r.listing.title,
          listingPrice: r.listing.price,
          paymentAmount: r.payments[0]?.amount,
          paymentStatus: r.payments[0]?.status,
          hasCommission: !!r.referralCommission,
          commission: r.referralCommission,
          createdAt: r.createdAt
        })),
        issues: user.referredById ? [] : ['User was not referred - no ambassador linked']
      });
    }

    if (!reservationId) {
      return NextResponse.json({ error: 'reservationId required' }, { status: 400 });
    }

    // Get full reservation details
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            referredById: true,
            referredBy: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                isAmbassador: true,
                referralCode: true
              }
            }
          }
        },
        referralCommission: true,
        listing: {
          select: {
            id: true,
            title: true,
            price: true
          }
        },
        payments: true
      }
    });

    if (!reservation) {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });
    }

    // Build debug info
    const debugInfo = {
      reservation: {
        id: reservation.id,
        paid: reservation.paid,
        userId: reservation.userId,
        listingTitle: reservation.listing.title,
        listingPrice: reservation.listing.price,
        createdAt: reservation.createdAt
      },
      user: reservation.user ? {
        id: reservation.user.id,
        email: reservation.user.email,
        name: `${reservation.user.firstName} ${reservation.user.lastName}`,
        referredById: reservation.user.referredById,
        referrer: reservation.user.referredBy ? {
          id: reservation.user.referredBy.id,
          email: reservation.user.referredBy.email,
          name: `${reservation.user.referredBy.firstName} ${reservation.user.referredBy.lastName}`,
          isAmbassador: reservation.user.referredBy.isAmbassador,
          referralCode: reservation.user.referredBy.referralCode
        } : null
      } : null,
      commission: reservation.referralCommission,
      payments: reservation.payments,
      issues: [] as string[]
    };

    // Identify issues
    if (!reservation.paid) {
      debugInfo.issues.push('Reservation is not marked as paid');
    }
    if (!reservation.userId) {
      debugInfo.issues.push('Reservation has no userId - reserver was not logged in');
    }
    if (reservation.user && !reservation.user.referredById) {
      debugInfo.issues.push('User was not referred by anyone');
    }
    if (reservation.user?.referredBy && !reservation.user.referredBy.isAmbassador) {
      debugInfo.issues.push('Referrer is not an ambassador');
    }
    if (reservation.referralCommission) {
      debugInfo.issues.push('Commission already processed');
    }

    return NextResponse.json(debugInfo);
  } catch (error) {
    console.error('Debug commission error:', error);
    return NextResponse.json({ error: 'Failed to debug' }, { status: 500 });
  }
}

// POST to manually process commission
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
    
    // Verify admin
    const admin = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    if (!admin || admin.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await req.json();
    const { reservationId, amount } = body;

    if (!reservationId) {
      return NextResponse.json({ error: 'reservationId required' }, { status: 400 });
    }

    // Get reservation to find amount if not provided
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        listing: { select: { price: true } },
        payments: { where: { status: 'PAID' }, take: 1 }
      }
    });

    if (!reservation) {
      return NextResponse.json({ error: 'Reservation not found' }, { status: 404 });
    }

    const paymentAmount = amount || reservation.payments[0]?.amount || reservation.listing.price;

    const result = await processAmbassadorCommission(reservationId, paymentAmount);

    return NextResponse.json({
      ...result,
      message: result.success 
        ? `Commission of GH₵${result.commissionAmount?.toFixed(2)} processed` 
        : 'Commission not processed - check debug endpoint for issues'
    });
  } catch (error) {
    console.error('Process commission error:', error);
    return NextResponse.json({ error: 'Failed to process' }, { status: 500 });
  }
}

// PUT to process all missing commissions for a user
export async function PUT(req: NextRequest) {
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
    const { userEmail } = body;

    if (!userEmail) {
      return NextResponse.json({ 
        error: 'userEmail required',
        usage: 'PUT with { userEmail } to process all missing commissions for a user'
      }, { status: 400 });
    }

    // Find user and their paid reservations without commission
    const user = await prisma.user.findUnique({
      where: { email: userEmail.toLowerCase() },
      include: {
        referredBy: {
          select: { id: true, isAmbassador: true }
        },
        reservations: {
          where: {
            paid: true
          },
          include: {
            payments: { where: { status: 'PAID' }, take: 1 },
            listing: { select: { price: true } },
            referralCommission: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: `User ${userEmail} not found` }, { status: 404 });
    }

    if (!user.referredById) {
      return NextResponse.json({ error: 'User was not referred by anyone' }, { status: 400 });
    }

    if (!user.referredBy?.isAmbassador) {
      return NextResponse.json({ error: 'Referrer is not an ambassador' }, { status: 400 });
    }

    // Filter out reservations that already have commission
    const reservationsToProcess = user.reservations.filter((r: any) => !r.referralCommission);

    const results = [];
    for (const reservation of reservationsToProcess) {
      const amount = reservation.payments[0]?.amount || reservation.listing.price;
      try {
        const result = await processAmbassadorCommission(reservation.id, amount);
        results.push({
          reservationId: reservation.id,
          amount,
          ...result
        });
      } catch (err: any) {
        results.push({
          reservationId: reservation.id,
          amount,
          success: false,
          error: err?.message || 'Unknown error'
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const totalCommission = results.reduce((sum, r) => sum + ((r as any).commissionAmount || 0), 0);

    return NextResponse.json({
      success: true,
      message: `Processed ${successCount} of ${results.length} reservations. Total commission: GH₵${totalCommission.toFixed(2)}`,
      results
    });
  } catch (error) {
    console.error('Process all commissions error:', error);
    return NextResponse.json({ error: 'Failed to process' }, { status: 500 });
  }
}
