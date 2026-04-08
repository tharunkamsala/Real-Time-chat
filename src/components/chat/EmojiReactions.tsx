'use client';

import { motion } from 'framer-motion';

const quickReactions = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

interface EmojiReactionsProps {
    onSelect: (emoji: string) => void;
}

export function EmojiReactions({ onSelect }: EmojiReactionsProps) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex gap-1 bg-card border border-border rounded-full px-2 py-1 shadow-lg"
        >
            {quickReactions.map((emoji) => (
                <button
                    key={emoji}
                    onClick={() => onSelect(emoji)}
                    className="w-8 h-8 flex items-center justify-center hover:bg-muted rounded-full transition-colors text-lg"
                >
                    {emoji}
                </button>
            ))}
        </motion.div>
    );
}
