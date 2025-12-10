import prisma from '@/lib/prisma';

const COMMISSION_PERCENTAGE = 2; // 2% commission
const PAYSTACK_FEE_PERCENTAGE = 1.95; // Paystack charges 1.95% fee

/**
 * Process ambassador commission for a paid reservation.
 * This should be called after a reservation is marked as paid.
 * Commission is calculated on the ORIGINAL reservation amount (before Paystack fee was added).
 */
export async function processAmbassadorCommission(
  reservationId: string,
  grossPaymentAmount: number
): Promise<{ success: boolean; ambassadorId?: string; commissionAmount?: number; reason?: string }> {
  try {
    console.log(`[Commission] Processing commission for reservation ${reservationId} with gross payment ${grossPaymentAmount}`);
    
    // Get the reservation with user info and payment details
    const reservation = await prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        user: {
          select: {
            id: true,
            referredById: true
          }
        },
        referralCommission: true, // Check if commission already exists
        payments: {
          where: { status: 'PAID' },
          take: 1,
          select: { amount: true }
        }
      }
    });

    if (!reservation) {
      console.log(`[Commission] Reservation ${reservationId} not found`);
      return { success: false, reason: 'Reservation not found' };
    }

    console.log(`[Commission] Reservation found: userId=${reservation.userId}, paid=${reservation.paid}, hasUser=${!!reservation.user}`);

    // Skip if commission already processed
    if (reservation.referralCommission) {
      console.log(`[Commission] Commission already processed for reservation ${reservationId}`);
      return { success: false, reason: 'Commission already processed' };
    }

    // If reservation has userId but user relation is null, try fetching user directly
    if (reservation.userId && !reservation.user) {
      console.log(`[Commission] User relation not loaded, fetching user directly: ${reservation.userId}`);
      const user = await prisma.user.findUnique({
        where: { id: reservation.userId },
        select: { id: true, referredById: true }
      });
      if (user) {
        (reservation as any).user = user;
      }
    }

    // Skip if no user or user was not referred
    if (!reservation.user || !reservation.user.referredById) {
      console.log(`[Commission] No referral for reservation ${reservationId}. User: ${reservation.user?.id || 'none'}, referredById: ${reservation.user?.referredById || 'none'}`);
      return { success: false, reason: `No referral link. userId: ${reservation.userId}, referredById: ${reservation.user?.referredById || 'none'}` };
    }

    const ambassadorId = reservation.user.referredById;

    // Verify the referrer is still an ambassador
    const ambassador = await prisma.user.findUnique({
      where: { id: ambassadorId },
      select: { id: true, isAmbassador: true }
    });

    if (!ambassador || !ambassador.isAmbassador) {
      console.log(`[Commission] Referrer ${ambassadorId} is not an ambassador`);
      return { success: false, reason: 'Referrer is not an ambassador' };
    }

    // Use grossPaymentAmount for calculations
    const amount = grossPaymentAmount;

    // Calculate NET amount after Paystack fee deduction
    const paystackFee = (amount * PAYSTACK_FEE_PERCENTAGE) / 100;
    const netAmount = amount - paystackFee;

    // Calculate commission on NET amount (not the gross amount)
    const commissionAmount = Math.floor((netAmount * COMMISSION_PERCENTAGE) / 100 * 100) / 100; // Round to 2 decimal places

    // Create commission and update wallet in a transaction
    await prisma.$transaction([
      // Create commission record
      prisma.commission.create({
        data: {
          ambassadorId,
          reservationId,
          grossAmount: amount,
          paystackFee: paystackFee,
          netAmount: netAmount,
          amount: commissionAmount,
          percentage: COMMISSION_PERCENTAGE
        }
      }),
      // Update ambassador wallet
      prisma.ambassadorWallet.upsert({
        where: { userId: ambassadorId },
        update: {
          balance: { increment: commissionAmount },
          totalEarned: { increment: commissionAmount }
        },
        create: {
          userId: ambassadorId,
          balance: commissionAmount,
          totalEarned: commissionAmount,
          totalWithdrawn: 0
        }
      })
    ]);

    console.log(`[Commission] Processed GH₵${commissionAmount.toFixed(2)} for ambassador ${ambassadorId} (Gross: GH₵${amount}, Paystack fee: GH₵${paystackFee.toFixed(2)}, Net: GH₵${netAmount.toFixed(2)})`);

    return {
      success: true,
      ambassadorId,
      commissionAmount
    };
  } catch (error: any) {
    console.error('[Commission] Error processing commission:', error);
    return { success: false, reason: error?.message || 'Unknown error' };
  }
}
