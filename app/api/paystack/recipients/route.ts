import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import prisma from '@/lib/prisma';

const PAYSTACK_BASE = 'https://api.paystack.co';

function getTokenFromHeadersOrCookie(req: Request) {
  const headerAuth = req.headers.get('authorization') || '';
  const bearerToken = headerAuth.startsWith('Bearer ') ? headerAuth.replace(/^Bearer\s+/i, '') : undefined;
  const cookie = req.headers.get('cookie') || '';
  const cookieToken = cookie.split('; ').find((r) => r.startsWith('rh_token='))?.split('=')[1];
  return bearerToken || cookieToken;
}

export async function POST(req: Request) {
  try {
    const secret = process.env.PAYSTACK_SECRET;
    if (!secret) return NextResponse.json({ error: 'Paystack secret not configured' }, { status: 500 });

    const token = getTokenFromHeadersOrCookie(req);
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const decoded = jwt.verify(token, process.env.JWT_SECRET || '') as any;
    const userId = decoded?.id || decoded?.userId;
    if (!userId) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

    const body = await req.json();
    const { type } = body || {};

    if (type === 'nuban') {
      const { accountNumber, bankCode, name, currency = 'NGN' } = body;
      if (!accountNumber || !bankCode || !name) return NextResponse.json({ error: 'Missing accountNumber, bankCode or name' }, { status: 400 });

      // Verify bank account via Paystack
      const resolveRes = await fetch(`${PAYSTACK_BASE}/bank/resolve?account_number=${encodeURIComponent(String(accountNumber))}&bank_code=${encodeURIComponent(String(bankCode))}`, {
        headers: { Authorization: `Bearer ${secret}` },
      });
      const resolveJson = await resolveRes.json();
      if (!resolveRes.ok || !resolveJson.status) {
        return NextResponse.json({ error: 'Failed to resolve bank account', details: resolveJson }, { status: 400 });
      }

      // Create transfer recipient
      const recipientPayload = {
        type: 'nuban',
        name: String(name),
        account_number: String(accountNumber),
        bank_code: String(bankCode),
        currency: String(currency || 'NGN'),
      };

      const createRes = await fetch(`${PAYSTACK_BASE}/transferrecipient`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(recipientPayload),
      });
      const createJson = await createRes.json();
      if (!createRes.ok || !createJson.status) {
        return NextResponse.json({ error: 'Failed to create recipient', details: createJson }, { status: 400 });
      }

      const recipient = createJson.data;

      // Persist recipient_code on user record
      try {
        await prisma.user.update({ where: { id: userId }, data: { paymentMethod: 'paystack', paystackAccount: recipient.recipient_code } });
      } catch (e) {
        console.warn('Failed to persist paystack recipient on user', (e as any)?.message || e);
      }

      return NextResponse.json({ ok: true, recipient });
    }

    // Support saving an email-based identifier without creating a recipient
    if (type === 'email') {
      const { email } = body;
      if (!email) return NextResponse.json({ error: 'Missing email' }, { status: 400 });
      try {
        await prisma.user.update({ where: { id: userId }, data: { paymentMethod: 'paystack', paystackAccount: String(email) } });
      } catch (e) {
        console.warn('Failed to persist paystack email on user', (e as any)?.message || e);
      }
      return NextResponse.json({ ok: true, saved: true });
    }

    return NextResponse.json({ error: 'Unsupported recipient type' }, { status: 400 });
  } catch (err: any) {
    console.error('/api/paystack/recipients error', err?.stack || err?.message || err);
    return NextResponse.json({ error: err?.message || 'Failed' }, { status: 500 });
  }
}
