import { NextResponse } from 'next/server';
import { AccessToken } from 'livekit-server-sdk';

function validateBody(body: unknown): body is { roomName: string; participantName: string } {
    if (!body) return false;
    const { roomName, participantName } = body as Record<string, unknown>;
    const validString = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
    return validString(roomName) && validString(participantName);
}

export async function POST(request: Request) {
    try {
        const payload = await request.json().catch(() => null);

        if (!validateBody(payload)) {
            return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
        }

        const { roomName, participantName } = payload;

        const apiKey = process.env.LIVEKIT_API_KEY;
        const apiSecret = process.env.LIVEKIT_API_SECRET;

        if (!apiKey || !apiSecret) {
            console.error('LiveKit credentials not configured');
            return NextResponse.json(
                { error: 'LiveKit not configured' },
                { status: 500 }
            );
        }

        // Create access token
        const at = new AccessToken(apiKey, apiSecret, {
            identity: participantName,
            name: participantName,
        });

        // Grant permissions
        at.addGrant({
            room: roomName,
            roomJoin: true,
            canPublish: true,
            canSubscribe: true,
            canPublishData: true,
        });

        // Generate token (valid for 1 hour)
        const token = await at.toJwt();

        return NextResponse.json({ token });
    } catch (error) {
        console.error('Error generating LiveKit token:', error);
        return NextResponse.json(
            { error: 'Failed to generate token' },
            { status: 500 }
        );
    }
}
