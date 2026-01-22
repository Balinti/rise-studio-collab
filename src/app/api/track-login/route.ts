import { NextRequest, NextResponse } from 'next/server';
import { trackUserLogin } from '@/lib/supabaseAppServer';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, email } = body;

    if (!userId || !email) {
      return NextResponse.json({ error: 'userId and email required' }, { status: 400 });
    }

    // Track the login (app is expected to be 'rise-studio-collab')
    await trackUserLogin(userId, email);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error tracking login:', error);
    // Return success anyway to not break the login flow
    return NextResponse.json({ success: true });
  }
}
