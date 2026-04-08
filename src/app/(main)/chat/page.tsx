'use client';

import { MessageCircle } from 'lucide-react';

export default function ChatPage() {
    return (
        <div className="flex-1 flex items-center justify-center chat-pattern">
            <div className="text-center">
                <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-muted mb-6">
                    <MessageCircle className="w-12 h-12 text-muted-foreground" />
                </div>
                <h2 className="text-2xl font-semibold text-foreground mb-2">WhisperWeb</h2>
                <p className="text-muted-foreground max-w-md">
                    Send and receive messages with end-to-end encryption. Select a chat from the sidebar to start messaging.
                </p>
            </div>
        </div>
    );
}
