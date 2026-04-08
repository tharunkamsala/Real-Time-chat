/**
 * Message Formatting & Rich Text Utilities
 * Handles bold, italic, code, quotes, and strikethrough formatting
 */

export type FormatType = 'bold' | 'italic' | 'strikethrough' | 'code' | 'quote';

export interface TextFormat {
    type: FormatType;
    start: number;
    end: number;
}

export interface FormattedText {
    text: string;
    formats: TextFormat[];
}

/**
 * Parse markdown-style formatting syntax into structured formats
 * Supports: **bold**, *italic*, ~~strikethrough~~, `code`, > quote
 */
export function parseMessageFormatting(content: string): FormattedText {
    const formats: TextFormat[] = [];
    let plainText = '';
    let offset = 0;

    // Pattern: **bold**, *italic*, ~~strikethrough~~, `code`, > quote
    const patterns = [
        { regex: /\*\*(.+?)\*\*/g, type: 'bold' as FormatType },
        { regex: /\*(.+?)\*/g, type: 'italic' as FormatType },
        { regex: /~~(.+?)~~/g, type: 'strikethrough' as FormatType },
        { regex: /`(.+?)`/g, type: 'code' as FormatType },
    ];

    let processedContent = content;
    let textOffset = 0;

    for (const { regex, type } of patterns) {
        let match;
        const tempContent = processedContent;
        const matches: Array<{ start: number; end: number; content: string }> = [];

        // Collect all matches first
        while ((match = regex.exec(tempContent)) !== null) {
            matches.push({
                start: match.index,
                end: match.index + match[0].length,
                content: match[1],
            });
        }

        // Process matches in reverse to avoid offset issues
        for (let i = matches.length - 1; i >= 0; i--) {
            const m = matches[i];
            const before = processedContent.substring(0, m.start);
            const after = processedContent.substring(m.end);

            formats.push({
                type,
                start: before.length,
                end: before.length + m.content.length,
            });

            processedContent = before + m.content + after;
        }
    }

    // Handle block quotes
    const lines = processedContent.split('\n');
    let lineOffset = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith('> ')) {
            formats.push({
                type: 'quote',
                start: lineOffset,
                end: lineOffset + line.length - 2,
            });
            lines[i] = line.slice(2);
        }
        lineOffset += line.length + 1; // +1 for newline
    }

    return {
        text: processedContent,
        formats: formats.sort((a, b) => a.start - b.start),
    };
}

/**
 * Apply formatting tags to text
 */
export function applyFormatting(text: string, format: FormatType, start: number, end: number): string {
    const before = text.substring(0, start);
    const formatted = text.substring(start, end);
    const after = text.substring(end);

    const tags: Record<FormatType, { open: string; close: string }> = {
        bold: { open: '**', close: '**' },
        italic: { open: '*', close: '*' },
        strikethrough: { open: '~~', close: '~~' },
        code: { open: '`', close: '`' },
        quote: { open: '> ', close: '' },
    };

    const tag = tags[format];
    return `${before}${tag.open}${formatted}${tag.close}${after}`;
}

/**
 * Remove all formatting from text
 */
export function stripFormatting(content: string): string {
    return content
        .replace(/\*\*(.+?)\*\*/g, '$1') // bold
        .replace(/\*(.+?)\*/g, '$1') // italic
        .replace(/~~(.+?)~~/g, '$1') // strikethrough
        .replace(/`(.+?)`/g, '$1') // code
        .replace(/^> /gm, ''); // quotes
}

/**
 * Render formatted text to HTML
 */
export function renderFormattedText(text: string, formats: TextFormat[]): string {
    if (!formats || formats.length === 0) {
        return escapeHtml(text);
    }

    const tags: Record<FormatType, { open: string; close: string }> = {
        bold: { open: '<strong>', close: '</strong>' },
        italic: { open: '<em>', close: '</em>' },
        strikethrough: { open: '<del>', close: '</del>' },
        code: { open: '<code>', close: '</code>' },
        quote: { open: '<blockquote>', close: '</blockquote>' },
    };

    // Sort formats by start position
    const sortedFormats = [...formats].sort((a, b) => a.start - b.start);

    let html = '';
    let lastEnd = 0;

    for (const format of sortedFormats) {
        // Add unformatted text before this format
        html += escapeHtml(text.substring(lastEnd, format.start));

        // Add formatted text
        const tag = tags[format.type];
        html += tag.open + escapeHtml(text.substring(format.start, format.end)) + tag.close;

        lastEnd = format.end;
    }

    // Add remaining text
    html += escapeHtml(text.substring(lastEnd));

    return html;
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
    const map: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Get text statistics (word count, character count)
 */
export function getTextStats(text: string): { wordCount: number; charCount: number } {
    const charCount = text.length;
    const wordCount = text.trim().split(/\s+/).filter((w) => w.length > 0).length;

    return { wordCount, charCount };
}
