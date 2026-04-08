import { NextResponse } from 'next/server';
import { authenticator } from 'otplib';
import { createClient } from '@/lib/supabase/server';

function validateBody(body: unknown): body is { userId: string; code: string; enableTOTP?: boolean } {
    if (
        !body ||
        typeof (body as Record<string, unknown>).userId !== 'string' ||
        typeof (body as Record<string, unknown>).code !== 'string'
    ) {
        return false;
    }

    const { userId, code } = body as { userId: string; code: string };
    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    return uuidPattern.test(userId) && /^\d{6}$/.test(code);
}

export async function POST(request: Request) {
    try {
        const payload = await request.json().catch(() => null);

        if (!validateBody(payload)) {
            return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
        }

        const { userId, code, enableTOTP } = payload;

        const supabase = createClient();

        // Get the user's TOTP secret
        const { data: profile, error: fetchError } = await supabase
            .from('profiles')
            .select('totp_secret')
            .eq('id', userId)
            .single();

        if (fetchError || !profile?.totp_secret) {
            return NextResponse.json(
                { error: 'TOTP not configured for this user' },
                { status: 400 }
            );
        }

        // Verify the code
        const isValid = authenticator.verify({
            token: code,
            secret: profile.totp_secret,
        });

        if (isValid && enableTOTP) {
            // Enable TOTP for the user
            await supabase
                .from('profiles')
                .update({
                    totp_enabled: true,
                    totp_verified: true,
                })
                .eq('id', userId);
        }

        return NextResponse.json({ valid: isValid });
    } catch (error) {
        console.error('Error verifying TOTP:', error);
        return NextResponse.json(
            { error: 'Failed to verify TOTP' },
            { status: 500 }
        );
    }
}
