import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

// Minimal security-hardening headers applied globally.
const securityHeaders: Record<string, string> = {
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'X-DNS-Prefetch-Control': 'off',
};

if (process.env.NODE_ENV === 'production') {
    securityHeaders['Strict-Transport-Security'] = 'max-age=63072000; includeSubDomains; preload';
}

// Content Security Policy: restrictive defaults with allowances for data/blob assets and websocket connections.
const cspHeader = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "connect-src 'self' https: wss:",
    "media-src 'self' data: blob: https:",
    "frame-ancestors 'self'",
    "form-action 'self'",
    "base-uri 'self'",
].join('; ');

// Simple in-memory rate limiter (best-effort, per-instance). For production, replace with a durable store.
type RateRecord = { count: number; resetAt: number };
const RATE_LIMIT = 100; // requests per window
const RATE_WINDOW_MS = 60_000; // 1 minute
const rateBucket = (globalThis as any).__whisperweb_rate__ || new Map<string, RateRecord>();
(globalThis as any).__whisperweb_rate__ = rateBucket;

function getClientIp(request: NextRequest) {
    const forwardedFor = request.headers.get('x-forwarded-for');
    if (forwardedFor) {
        const parts = forwardedFor.split(',').map(p => p.trim()).filter(Boolean);
        if (parts.length > 0) return parts[0];
    }
    return request.ip || 'unknown';
}

function rateLimit(request: NextRequest): NextResponse | null {
    // Only rate-limit API routes
    if (!request.nextUrl.pathname.startsWith('/api')) return null;

    const ip = getClientIp(request);
    const now = Date.now();
    const bucket = rateBucket.get(ip);

    if (!bucket || bucket.resetAt < now) {
        rateBucket.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
        return null;
    }

    if (bucket.count >= RATE_LIMIT) {
        const retryAfter = Math.max(0, Math.floor((bucket.resetAt - now) / 1000));
        return new NextResponse('Too Many Requests', {
            status: 429,
            headers: {
                'Retry-After': retryAfter.toString(),
                'X-RateLimit-Limit': RATE_LIMIT.toString(),
                'X-RateLimit-Remaining': '0',
                'X-RateLimit-Reset': Math.floor(bucket.resetAt / 1000).toString(),
            },
        });
    }

    bucket.count += 1;
    return null;
}

export async function middleware(request: NextRequest) {
    const limited = rateLimit(request);
    if (limited) return limited;

    const response = await updateSession(request);

    // Apply security headers when possible.
    if (response instanceof NextResponse) {
        Object.entries(securityHeaders).forEach(([key, value]) => {
            response.headers.set(key, value);
        });
        response.headers.set('Content-Security-Policy', cspHeader);
        const ip = getClientIp(request);
        const bucket = rateBucket.get(ip);
        if (bucket) {
            response.headers.set('X-RateLimit-Limit', RATE_LIMIT.toString());
            response.headers.set('X-RateLimit-Remaining', Math.max(0, RATE_LIMIT - bucket.count).toString());
            response.headers.set('X-RateLimit-Reset', Math.floor(bucket.resetAt / 1000).toString());
        }
        return response;
    }

    return response;
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * Feel free to modify this pattern to include more paths.
         */
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
};
