import { NextResponse } from 'next/server';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { createClient } from '@/lib/supabase/server';

function validateBody(payload: unknown): payload is { userId: string; email: string } {
    if (
        !payload ||
        typeof (payload as Record<string, unknown>).userId !== 'string' ||
        typeof (payload as Record<string, unknown>).email !== 'string'
    ) {
        return false;
    }

    const { userId, email } = payload as { userId: string; email: string };

    // Basic validation for UUID/email shape to avoid pulling in external deps
    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

    return uuidPattern.test(userId) && emailPattern.test(email);
}

export async function POST(request: Request) {
    try {
        const payload = await request.json().catch(() => null);

        if (!validateBody(payload)) {
            return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
        }

        const { userId, email } = payload;

        // Generate a new TOTP secret
        const secret = authenticator.generateSecret();

        // Create the OTP auth URL for QR code
        const otpAuthUrl = authenticator.keyuri(email, 'WhisperWeb', secret);

        // Generate QR code as data URL
        const qrCode = await QRCode.toDataURL(otpAuthUrl);

        // Store the secret in the database (not verified yet)
        const supabase = createClient();
        const { error } = await supabase
            .from('profiles')
            .update({
                totp_secret: secret,
                totp_enabled: false,
                totp_verified: false,
            })
            .eq('id', userId);

        if (error) {
            console.error('Error saving TOTP secret:', error);
            return NextResponse.json(
                { error: 'Failed to save TOTP secret' },
                { status: 500 }
            );
        }

        return NextResponse.json({
            qrCode,
            secret,
        });
    } catch (error) {
        console.error('Error generating TOTP:', error);
        return NextResponse.json(
            { error: 'Failed to generate TOTP' },
            { status: 500 }
        );
    }
}
