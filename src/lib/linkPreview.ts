/**
 * Link Preview Utilities
 * Extracts URLs from messages and fetches metadata (title, description, image)
 * Uses Open Graph and other meta tags
 */

export interface LinkMetadata {
    url: string;
    title?: string;
    description?: string;
    image?: string;
    domain?: string;
}

/**
 * Extract URLs from message content
 */
export function extractUrls(content: string): string[] {
    // URL regex that matches http(s), www, and common patterns
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-z0-9\-._~:/?#[\]@!$&'()*+,;=]+\.[a-z]{2,})/gi;
    const urls: string[] = [];
    let match;

    while ((match = urlRegex.exec(content)) !== null) {
        let url = match[0];
        // Add protocol if missing
        if (!url.match(/^https?:\/\//)) {
            url = 'https://' + url;
        }
        urls.push(url);
    }

    // Remove duplicates
    return [...new Set(urls)];
}

/**
 * Fetch metadata for a URL from the server
 * This should be called from a server action or API route for security
 */
export async function fetchLinkMetadata(url: string): Promise<LinkMetadata | null> {
    try {
        // Validate URL
        if (!isValidUrl(url)) {
            return null;
        }

        // Call API endpoint to fetch metadata (server-side)
        const response = await fetch('/api/link-preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url }),
        });

        if (!response.ok) {
            return null;
        }

        const data = await response.json();
        return {
            url,
            title: data.title,
            description: data.description,
            image: data.image,
            domain: getDomain(url),
        };
    } catch (error) {
        console.error('Error fetching link metadata:', error);
        return null;
    }
}

/**
 * Validate URL format
 */
export function isValidUrl(url: string): boolean {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

/**
 * Extract domain from URL
 */
export function getDomain(url: string): string {
    try {
        return new URL(url).hostname;
    } catch {
        return url;
    }
}

/**
 * Parse Open Graph metadata from HTML
 * Used on the server side to extract metadata
 */
export function parseOpenGraphMetadata(html: string): Partial<LinkMetadata> {
    const metadata: Partial<LinkMetadata> = {};

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch) {
        metadata.title = titleMatch[1].trim();
    }

    // Extract Open Graph meta tags
    const ogTitleMatch = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
    if (ogTitleMatch) {
        metadata.title = ogTitleMatch[1];
    }

    const ogDescriptionMatch = html.match(
        /<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i
    );
    if (ogDescriptionMatch) {
        metadata.description = ogDescriptionMatch[1];
    }

    const ogImageMatch = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
    if (ogImageMatch) {
        metadata.image = ogImageMatch[1];
    }

    // Fallback to regular meta tags
    if (!metadata.title) {
        const titleMatch = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
        if (titleMatch) {
            metadata.title = titleMatch[1].trim();
        }
    }

    if (!metadata.description) {
        const descriptionMatch = html.match(
            /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i
        );
        if (descriptionMatch) {
            metadata.description = descriptionMatch[1];
        }
    }

    return metadata;
}

/**
 * Sanitize and truncate metadata for display
 */
export function sanitizeMetadata(metadata: LinkMetadata): LinkMetadata {
    return {
        url: metadata.url,
        title: metadata.title ? metadata.title.substring(0, 100) : undefined,
        description: metadata.description ? metadata.description.substring(0, 200) : undefined,
        image: metadata.image,
        domain: metadata.domain,
    };
}

/**
 * Format domain for display (remove www)
 */
export function formatDomain(domain: string): string {
    return domain.replace(/^www\./, '');
}
