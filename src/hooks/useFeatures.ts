/**
 * Feature hooks for formatting, link previews, drafts, polls, notifications, search, and backups.
 */
import { useCallback, useEffect, useState } from 'react';
import {
    parseMessageFormatting,
    applyFormatting,
    stripFormatting,
    renderFormattedText,
    FormatType,
} from '@/lib/messageFormatting';
import { LinkMetadata, extractUrls } from '@/lib/linkPreview';
import {
    saveDraft,
    getDraft,
    deleteDraft,
    DraftMessage,
    requestNotificationPermission,
    scheduleNotification,
    SearchFilters,
    generateBackupFilename,
} from '@/lib/messageFeatures';
import type { Poll as PollType } from '@/types';

export function useMessageFormatting(initialContent: string = '') {
    const [content, setContent] = useState(initialContent);
    const [selectedRange, setSelectedRange] = useState<{ start: number; end: number } | null>(null);

    const formatSelected = useCallback(
        (type: FormatType) => {
            if (!selectedRange) return;

            const newContent = applyFormatting(content, type, selectedRange.start, selectedRange.end);
            setContent(newContent);
        },
        [content, selectedRange]
    );

    const parseFormatting = useCallback(() => {
        return parseMessageFormatting(content);
    }, [content]);

    const stripFormats = useCallback(() => {
        const stripped = stripFormatting(content);
        setContent(stripped);
        return stripped;
    }, [content]);

    const renderHTML = useCallback(() => {
        const parsed = parseMessageFormatting(content);
        return renderFormattedText(parsed.text, parsed.formats);
    }, [content]);

    return {
        content,
        setContent,
        selectedRange,
        setSelectedRange,
        formatSelected,
        parseFormatting,
        stripFormats,
        renderHTML,
    };
}

/**
 * useLinkPreview - Fetch and manage link previews
 */
export function useLinkPreview(content: string) {
    const [previews, setPreviews] = useState<Record<string, LinkMetadata>>({});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const fetchPreviews = async () => {
            const urls = extractUrls(content);
            if (urls.length === 0) {
                setPreviews({});
                return;
            }

            setLoading(true);
            const newPreviews: Record<string, LinkMetadata> = {};

            for (const url of urls) {
                try {
                    const response = await fetch('/api/link-preview', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ url }),
                    });

                    if (response.ok) {
                        const data = await response.json();
                        newPreviews[url] = data;
                    }
                } catch (error) {
                    console.error('Error fetching preview for', url, error);
                }
            }

            setPreviews(newPreviews);
            setLoading(false);
        };

        const timeoutId = setTimeout(fetchPreviews, 500); // Debounce
        return () => clearTimeout(timeoutId);
    }, [content]);

    return { previews, loading };
}

/**
 * useDraft - Manage message drafts
 */
export function useDraft(chatId: string) {
    const [draft, setDraft] = useState<DraftMessage | null>(null);

    useEffect(() => {
        const saved = getDraft(chatId);
        setDraft(saved);
    }, [chatId]);

    const saveDraftContent = useCallback(
        (content: string) => {
            saveDraft(chatId, content);
            setDraft({ chat_id: chatId, content, timestamp: Date.now() });
        },
        [chatId]
    );

    const clearDraft = useCallback(() => {
        deleteDraft(chatId);
        setDraft(null);
    }, [chatId]);

    return { draft, saveDraftContent, clearDraft };
}

/**
 * usePoll - Manage poll state
 */
export function usePoll() {
    const [question, setQuestion] = useState('');
    const [options, setOptions] = useState<Array<{ id: string; text: string }>>([
        { id: '1', text: '' },
        { id: '2', text: '' },
    ]);
    const [allowMultiple, setAllowMultiple] = useState(false);

    const addOption = useCallback(() => {
        setOptions((prev) => [...prev, { id: Date.now().toString(), text: '' }]);
    }, []);

    const removeOption = useCallback((id: string) => {
        setOptions((prev) => prev.filter((opt) => opt.id !== id));
    }, []);

    const updateOption = useCallback((id: string, text: string) => {
        setOptions((prev) => prev.map((opt) => (opt.id === id ? { ...opt, text } : opt)));
    }, []);

    const isValid = question.trim() && options.filter((opt) => opt.text.trim()).length >= 2;

    const reset = useCallback(() => {
        setQuestion('');
        setOptions([
            { id: '1', text: '' },
            { id: '2', text: '' },
        ]);
        setAllowMultiple(false);
    }, []);

    return {
        question,
        setQuestion,
        options,
        addOption,
        removeOption,
        updateOption,
        allowMultiple,
        setAllowMultiple,
        isValid,
        reset,
    };
}

/**
 * useNotifications - Manage notification permissions and scheduling
 */
export function useNotifications() {
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const [supported, setSupported] = useState(false);

    useEffect(() => {
        setSupported('Notification' in window);
        if ('Notification' in window) {
            setPermission(Notification.permission);
        }
    }, []);

    const requestPermission = useCallback(async () => {
        if (!supported) return false;

        const granted = await requestNotificationPermission();
        if (granted) {
            setPermission('granted');
        }
        return granted;
    }, [supported]);

    const notify = useCallback(
        (title: string, options?: NotificationOptions) => {
            if (permission === 'granted') {
                return scheduleNotification(title, options);
            }
            return null;
        },
        [permission]
    );

    return { supported, permission, requestPermission, notify };
}

/**
 * useMessageSearch - Search messages with filters
 */
export function useMessageSearch() {
    const [filters, setFilters] = useState<SearchFilters>({ query: '' });
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const search = useCallback(async (newFilters: SearchFilters) => {
        if (!newFilters.query.trim()) {
            setResults([]);
            return;
        }

        setLoading(true);
        setFilters(newFilters);

        try {
            const response = await fetch('/api/messages/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newFilters),
            });

            if (response.ok) {
                const data = await response.json();
                setResults(data);
            }
        } catch (error) {
            console.error('Search error:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    const clearSearch = useCallback(() => {
        setResults([]);
        setFilters({ query: '' });
    }, []);

    return { filters, results, loading, search, clearSearch };
}

/**
 * useBackup - Manage backups
 */
export function useBackup() {
    const [backupLoading, setBackupLoading] = useState(false);
    const [backupError, setBackupError] = useState<string | null>(null);
    const [lastBackup, setLastBackup] = useState<Date | null>(null);

    const createBackup = useCallback(async (type: 'full' | 'incremental' = 'full') => {
        setBackupLoading(true);
        setBackupError(null);

        try {
            const response = await fetch('/api/backup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ type }),
            });

            if (!response.ok) {
                throw new Error('Backup creation failed');
            }

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = generateBackupFilename(type);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            setLastBackup(new Date());
        } catch (error) {
            setBackupError(error instanceof Error ? error.message : 'Backup failed');
        } finally {
            setBackupLoading(false);
        }
    }, []);

    return { backupLoading, backupError, lastBackup, createBackup };
}
