import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
const ACCESS_TOKEN = process.env.FACEBOOK_CAPI_ACCESS_TOKEN;
const CAPI_URL = `https://graph.facebook.com/v19.0/${PIXEL_ID}/events`;

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-\(\)]/g, '');
}

const SUPPORTED_EVENTS = [
  'CompleteRegistration', 'Lead', 'SubmitApplication', 'Purchase',
  'InitiateCheckout', 'AddPaymentInfo', 'Contact', 'Subscribe',
  'Schedule', 'AddToWishlist', 'StartTrial',
  'ViewContent', 'Search',
];

interface EventPayload {
  event_name: string;
  event_time?: number;
  event_source_url?: string;
  event_id?: string;
  test_event_code?: string;
  user_data: {
    email?: string;
    phone?: string;
    fn?: string;
    ln?: string;
    ct?: string;
    st?: string;
    zp?: string;
    country?: string;
    external_id?: string;
    client_ip_address?: string;
    client_user_agent?: string;
    fbp?: string;
    fbc?: string;
  };
  custom_data?: Record<string, any>;
}

export async function POST(request: NextRequest) {
  if (!PIXEL_ID || !ACCESS_TOKEN) {
    return NextResponse.json({ message: 'CAPI not configured' }, { status: 200 });
  }

  let body: EventPayload;
  try {
    body = (await request.json()) as EventPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const {
    event_name, event_time, event_source_url, event_id, test_event_code,
    user_data, custom_data,
  } = body;

  if (!event_name || !SUPPORTED_EVENTS.includes(event_name)) {
    return NextResponse.json({
      error: `Unsupported event_name. Supported: ${SUPPORTED_EVENTS.join(', ')}`,
    }, { status: 400 });
  }

  if (!user_data || (!user_data.email && !user_data.external_id && !user_data.fbp)) {
    return NextResponse.json({
      error: 'At least one of email, external_id, or fbp is required in user_data',
    }, { status: 400 });
  }

  const hashedUserData: Record<string, string> = {};
  if (user_data?.email) {
    hashedUserData['em'] = sha256(user_data.email);
  }
  if (user_data?.phone) {
    hashedUserData['ph'] = sha256(normalizePhone(user_data.phone));
  }
  if (user_data?.fn) {
    hashedUserData['fn'] = sha256(user_data.fn);
  }
  if (user_data?.ln) {
    hashedUserData['ln'] = sha256(user_data.ln);
  }
  if (user_data?.ct) {
    hashedUserData['ct'] = sha256(user_data.ct);
  }
  if (user_data?.st) {
    hashedUserData['st'] = sha256(user_data.st);
  }
  if (user_data?.zp) {
    hashedUserData['zp'] = sha256(user_data.zp);
  }
  if (user_data?.country) {
    hashedUserData['country'] = sha256(user_data.country);
  }
  if (user_data?.external_id) {
    hashedUserData['external_id'] = sha256(user_data.external_id);
  }

  hashedUserData['client_ip_address'] =
    user_data?.client_ip_address ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '';
  hashedUserData['client_user_agent'] =
    user_data?.client_user_agent ||
    request.headers.get('user-agent') ||
    '';

  if (user_data?.fbp) {
    hashedUserData['fbp'] = user_data.fbp;
  }
  if (user_data?.fbc) {
    hashedUserData['fbc'] = user_data.fbc;
  }

  const eventPayload: Record<string, any> = {
    data: [
      {
        event_name,
        event_time: event_time ?? Math.floor(Date.now() / 1000),
        event_source_url: event_source_url ?? '',
        action_source: 'website',
        ...(event_id ? { event_id } : {}),
        user_data: hashedUserData,
        ...(custom_data ? { custom_data } : {}),
      },
    ],
    ...(test_event_code ? { test_event_code } : {}),
  };

  try {
    const fbResponse = await fetch(`${CAPI_URL}?access_token=${ACCESS_TOKEN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eventPayload),
    });

    const fbResult = await fbResponse.json();

    if (!fbResponse.ok) {
      return NextResponse.json(
        { error: 'Facebook CAPI error', details: fbResult },
        { status: 502 },
      );
    }

    return NextResponse.json({ success: true, result: fbResult });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to reach Facebook CAPI', details: String(error) },
      { status: 502 },
    );
  }
}
