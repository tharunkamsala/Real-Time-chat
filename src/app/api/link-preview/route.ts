import { parseOpenGraphMetadata } from '@/lib/linkPreview';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Whitelist of allowed domains for security
const ALLOWED_DOMAINS = [
    'youtube.com',
    'youtu.be',
    'github.com',
    'github.io',
    'twitter.com',
    'x.com',
    'linkedin.com',
    'medium.com',
    'dev.to',
    'stackoverflow.com',
    'npm.com',
    'npmjs.com',
];

function isDomainAllowed(url: string): boolean {
    try {
        const { hostname } = new URL(url);
        return ALLOWED_DOMAINS.some((domain) => hostname.endsWith(domain));
    } catch {
        return false;
    }
}

export async function POST(request: NextRequest) {
    let supabase;
    let normalizedUrl: string | null = null;

    try {
        supabase = await createClient();
        const { url } = await request.json();

        if (!url || typeof url !== 'string') {
            return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
        }

        // Security: validate and check domain whitelist
        try {
            new URL(url);
        } catch {
            return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 });
        }

        // Check domain whitelist
        if (!isDomainAllowed(url)) {
            return NextResponse.json({ error: 'Domain not allowed' }, { status: 403 });
        }

        normalizedUrl = new URL(url).toString();
        const cacheCutoff = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(); // 24h cache

        // Try cached preview first (fresh within 24h)
        const { data: cached } = await supabase
            .from('link_previews')
            .select('*')
            .eq('url', normalizedUrl)
            .gt('created_at', cacheCutoff)
            .limit(1)
            .single();

        if (cached) {
            return NextResponse.json({
                url: cached.url,
                title: cached.title || 'No title',
                description: cached.description || '',
                image: cached.image_url || null,
                domain: cached.domain || new URL(normalizedUrl).hostname,
                cached: true,
            });
        }

        // Fetch with timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

        const response = await fetch(normalizedUrl, {
            headers: {
                'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            },
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const contentType = response.headers.get('content-type');
        if (!contentType?.includes('text/html')) {
            return NextResponse.json({ error: 'Not an HTML page' }, { status: 400 });
        }

        const html = await response.text();
        const metadata = parseOpenGraphMetadata(html);
        const payload = {
            url: normalizedUrl,
            title: metadata.title || 'No title',
            description: metadata.description || '',
            image: metadata.image || null,
            domain: new URL(normalizedUrl).hostname,
        };

        // Persist in cache table for reuse; ignore failures so the response still succeeds
        await supabase.from('link_previews').insert({
            url: normalizedUrl,
            title: payload.title,
            description: payload.description,
            image_url: payload.image,
            domain: payload.domain,
        });

        return NextResponse.json(payload);
    } catch (error) {
        console.error('Error fetching link preview:', error);

        // Fallback: return oldest cached preview if available
        if (supabase) {
            try {
                const { data: fallback } = await supabase
                    .from('link_previews')
                    .select('*')
                    .eq('url', normalizedUrl || '')
                    .order('created_at', { ascending: false })
                    .limit(1)
                    .single();

                if (fallback) {
                    return NextResponse.json({
                        url: fallback.url,
                        title: fallback.title || 'No title',
                        description: fallback.description || '',
                        image: fallback.image_url || null,
                        domain: fallback.domain,
                        cached: true,
                        stale: true,
                    });
                }
            } catch (innerError) {
                console.error('Link preview fallback failed:', innerError);
            }
        }

        return NextResponse.json({ error: 'Failed to fetch preview' }, { status: 500 });
    }
}
