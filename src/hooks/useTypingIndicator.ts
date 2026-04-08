import { useEffect, useRef, useCallback } from 'react';

export function useTypingIndicator(
    chatId: string,
    userId: string,
    startTyping: (chatId: string, userId: string) => Promise<void>,
    stopTyping: (chatId: string, userId: string) => Promise<void>
) {
    const timeoutRef = useRef<NodeJS.Timeout>();

    const handleTyping = useCallback(() => {
        startTyping(chatId, userId);

        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        timeoutRef.current = setTimeout(() => {
            stopTyping(chatId, userId);
        }, 3000);
    }, [chatId, userId, startTyping, stopTyping]);

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            stopTyping(chatId, userId);
        };
    }, [chatId, userId, stopTyping]);

    return handleTyping;
}
