/**
 * Message Features Utilities
 * Handles drafts, scheduled messages, polls, threads, etc.
 */

/**
 * Message Draft Functions
 */
export interface DraftMessage {
    chat_id: string;
    content: string;
    timestamp: number;
}

const DRAFTS_STORAGE_KEY = 'message_drafts';

export function saveDraft(chatId: string, content: string): void {
    try {
        const drafts = getDrafts();
        drafts[chatId] = {
            chat_id: chatId,
            content,
            timestamp: Date.now(),
        };
        localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    } catch (error) {
        console.error('Error saving draft:', error);
    }
}

export function getDraft(chatId: string): DraftMessage | null {
    try {
        const drafts = getDrafts();
        return drafts[chatId] || null;
    } catch {
        return null;
    }
}

export function getDrafts(): Record<string, DraftMessage> {
    try {
        const stored = localStorage.getItem(DRAFTS_STORAGE_KEY);
        return stored ? JSON.parse(stored) : {};
    } catch {
        return {};
    }
}

export function deleteDraft(chatId: string): void {
    try {
        const drafts = getDrafts();
        delete drafts[chatId];
        localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(drafts));
    } catch (error) {
        console.error('Error deleting draft:', error);
    }
}

/**
 * Message Status Helpers
 */
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export function getStatusIcon(status: MessageStatus): string {
    switch (status) {
        case 'sending':
            return '⏱️';
        case 'sent':
            return '✓';
        case 'delivered':
            return '✓✓';
        case 'read':
            return '✓✓'; // Show in blue in CSS
        case 'failed':
            return '✗';
        default:
            return '⏱️';
    }
}

export function getStatusColor(status: MessageStatus): string {
    switch (status) {
        case 'sending':
            return 'text-gray-400';
        case 'sent':
        case 'delivered':
            return 'text-gray-500';
        case 'read':
            return 'text-blue-500';
        case 'failed':
            return 'text-red-500';
        default:
            return 'text-gray-400';
    }
}

/**
 * Poll Helper Functions
 */
export function generatePollId(): string {
    return `poll_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function calculatePollStats(
    options: Array<{ id: string; text: string; votes?: number }>,
    totalVotes: number
) {
    return options.map((option) => ({
        ...option,
        percentage: totalVotes > 0 ? Math.round(((option.votes || 0) / totalVotes) * 100) : 0,
        width: totalVotes > 0 ? Math.round(((option.votes || 0) / totalVotes) * 100) : 0,
    }));
}

/**
 * Scheduled Message Helpers
 */
export function formatScheduledTime(date: Date): string {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === now.toDateString()) {
        return `Today at ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (date.toDateString() === tomorrow.toDateString()) {
        return `Tomorrow at ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    }

    return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function isValidScheduleTime(date: Date): boolean {
    const now = new Date();
    // Allow scheduling up to 1 year in advance
    const maxDate = new Date(now);
    maxDate.setFullYear(maxDate.getFullYear() + 1);

    return date > now && date <= maxDate;
}

/**
 * Status/Stories Helpers
 */
export function isStatusExpired(expiresAt: string): boolean {
    return new Date(expiresAt) < new Date();
}

export function getStatusTimeRemaining(expiresAt: string): string {
    const now = new Date();
    const expires = new Date(expiresAt);
    const diff = expires.getTime() - now.getTime();

    if (diff < 0) return 'Expired';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
}

/**
 * Chat Category Helpers
 */
export const DEFAULT_CATEGORY_COLORS = [
    '#FF6B6B', // red
    '#4ECDC4', // teal
    '#45B7D1', // blue
    '#FFA07A', // salmon
    '#98D8C8', // mint
    '#F7DC6F', // yellow
    '#BB8FCE', // purple
    '#85C1E2', // light blue
];

export function getRandomCategoryColor(): string {
    return DEFAULT_CATEGORY_COLORS[Math.floor(Math.random() * DEFAULT_CATEGORY_COLORS.length)];
}

/**
 * Sticker Helpers
 */
export function getDefaultStickerPacks(): Array<{ id: string; name: string; emoji: string }> {
    return [
        { id: 'smileys', name: 'Smileys & Emotions', emoji: '😀' },
        { id: 'people', name: 'People & Body', emoji: '👋' },
        { id: 'nature', name: 'Nature', emoji: '🌸' },
        { id: 'food', name: 'Food & Drink', emoji: '🍕' },
        { id: 'travel', name: 'Travel & Places', emoji: '✈️' },
        { id: 'activities', name: 'Activities', emoji: '⚽' },
        { id: 'objects', name: 'Objects', emoji: '💡' },
        { id: 'symbols', name: 'Symbols', emoji: '❤️' },
    ];
}

/**
 * Block/Report Helpers
 */
export const REPORT_REASONS = [
    'Spam',
    'Harassment',
    'Hate speech',
    'Violence',
    'Sexual content',
    'Scam/Fraud',
    'Misinformation',
    'Other',
];

/**
 * Notification Helpers
 */
export function scheduleNotification(
    title: string,
    options?: NotificationOptions
): Notification | null {
    if ('Notification' in window && Notification.permission === 'granted') {
        try {
            return new Notification(title, options);
        } catch (error) {
            console.error('Error showing notification:', error);
            return null;
        }
    }
    return null;
}

export async function requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
        return false;
    }

    if (Notification.permission === 'granted') {
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }

    return false;
}

/**
 * Message Search Helpers
 */
export interface SearchFilters {
    query: string;
    from?: string; // user_id
    chatId?: string;
    startDate?: Date;
    endDate?: Date;
    messageType?: string; // 'text', 'image', 'video', etc.
    hasAttachments?: boolean;
}

export function buildSearchQuery(filters: SearchFilters): string {
    let query = filters.query;

    if (filters.from) {
        query += ` from:${filters.from}`;
    }
    if (filters.messageType) {
        query += ` type:${filters.messageType}`;
    }
    if (filters.hasAttachments) {
        query += ` has:attachment`;
    }

    return query;
}

/**
 * Backup & Export Helpers
 */
export function generateBackupFilename(type: 'full' | 'incremental' = 'full'): string {
    const date = new Date().toISOString().split('T')[0];
    return `whisperweb_${type}_backup_${date}.json`;
}

export function generateChatExportFilename(): string {
    const date = new Date().toISOString().split('T')[0];
    return `whisperweb_chats_${date}.txt`;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Safe JSON parse with fallback
 */
export function safeJsonParse<T>(json: string, fallback: T): T {
    try {
        return JSON.parse(json);
    } catch {
        return fallback;
    }
}
