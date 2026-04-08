'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import EmojiPicker, { EmojiClickData, Theme } from 'emoji-picker-react';
import { useTheme } from 'next-themes';
import {
    Smile,
    Paperclip,
    Mic,
    Send,
    X,
    Image as ImageIcon,
    Video,
    FileText,
    Camera,
    Gift,
} from 'lucide-react';
import { encryptMessage } from '@/lib/encryption';
import { GiphyPicker } from './GiphyPicker';
import { VoiceRecorder } from './VoiceRecorder';
import toast from 'react-hot-toast';

interface MessageInputProps {
    chatId: string;
}

export function MessageInput({ chatId }: MessageInputProps) {
    const { theme } = useTheme();
    const { user } = useAuthStore();
    const { sendMessage, replyingTo, setReplyingTo, startTyping, stopTyping } = useChatStore();
    const [content, setContent] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showGiphyPicker, setShowGiphyPicker] = useState(false);
    const [showAttachMenu, setShowAttachMenu] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout>();

    // Handle typing indicator
    const handleTyping = useCallback(() => {
        if (!user) return;

        startTyping(chatId, user.id);

        // Clear existing timeout
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        // Stop typing after 3 seconds of inactivity
        typingTimeoutRef.current = setTimeout(() => {
            stopTyping(chatId, user.id);
        }, 3000);
    }, [chatId, user, startTyping, stopTyping]);

    // Cleanup typing on unmount
    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
            if (user) {
                stopTyping(chatId, user.id);
            }
        };
    }, [chatId, user, stopTyping]);

    const handleSend = async () => {
        if (!content.trim() && !isRecording) return;
        if (!user) return;

        // Stop typing indicator
        stopTyping(chatId, user.id);
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        // Encrypt message content (fake E2E)
        const encryptedContent = encryptMessage(content.trim());

        await sendMessage({
            chat_id: chatId,
            sender_id: user.id,
            content: encryptedContent,
            type: 'text',
            reply_to_id: replyingTo?.id,
        });

        setContent('');
        setReplyingTo(null);
        textareaRef.current?.focus();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleEmojiSelect = (emojiData: EmojiClickData) => {
        setContent((prev) => prev + emojiData.emoji);
        textareaRef.current?.focus();
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video' | 'document') => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        setIsUploading(true);
        setShowAttachMenu(false);

        try {
            const supabase = createClient();
            const fileExt = file.name.split('.').pop();
            const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
            const filePath = `${user.id}/${chatId}/${fileName}`;

            // Upload to Supabase Storage
            const { error: uploadError } = await supabase.storage
                .from('chat-media')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('chat-media')
                .getPublicUrl(filePath);

            // Send message with media
            await sendMessage({
                chat_id: chatId,
                sender_id: user.id,
                type,
                media_url: publicUrl,
                media_type: file.type,
                media_name: file.name,
                media_size: file.size,
                reply_to_id: replyingTo?.id,
            });

            setReplyingTo(null);
            toast.success(`${type} sent!`);
        } catch {
            toast.error(`Failed to upload ${type}`);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleGifSelect = async (gifUrl: string) => {
        if (!user) return;

        await sendMessage({
            chat_id: chatId,
            sender_id: user.id,
            type: 'gif',
            media_url: gifUrl,
            reply_to_id: replyingTo?.id,
        });

        setShowGiphyPicker(false);
        setReplyingTo(null);
        toast.success('GIF sent!');
    };

    const handleVoiceMessage = async (audioBlob: Blob, duration: number) => {
        if (!user) return;

        setIsUploading(true);

        try {
            const supabase = createClient();
            const fileName = `${Date.now()}-voice.webm`;
            const filePath = `${user.id}/${chatId}/${fileName}`;

            // Upload voice message
            const { error: uploadError } = await supabase.storage
                .from('voice-messages')
                .upload(filePath, audioBlob);

            if (uploadError) throw uploadError;

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
                .from('voice-messages')
                .getPublicUrl(filePath);

            // Send voice message
            await sendMessage({
                chat_id: chatId,
                sender_id: user.id,
                type: 'voice',
                media_url: publicUrl,
                media_type: 'audio/webm',
                media_duration: Math.round(duration),
                reply_to_id: replyingTo?.id,
            });

            setReplyingTo(null);
            toast.success('Voice message sent!');
        } catch {
            toast.error('Failed to send voice message');
        } finally {
            setIsUploading(false);
            setIsRecording(false);
        }
    };

    return (
        <div className="border-t border-border bg-card">
            {/* Reply preview */}
            <AnimatePresence>
                {replyingTo && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-4 py-2 bg-muted/50 flex items-center gap-3"
                    >
                        <div className="flex-1 border-l-4 border-whatsapp-green pl-3">
                            <p className="text-xs font-medium text-whatsapp-green">
                                {replyingTo.sender?.full_name || 'Reply'}
                            </p>
                            <p className="text-sm text-muted-foreground truncate">
                                {replyingTo.content?.slice(0, 50)}
                            </p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => setReplyingTo(null)}>
                            <X className="w-4 h-4" />
                        </Button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Voice recording UI */}
            <AnimatePresence>
                {isRecording && (
                    <VoiceRecorder
                        onComplete={handleVoiceMessage}
                        onCancel={() => setIsRecording(false)}
                    />
                )}
            </AnimatePresence>

            {/* Main input area */}
            {!isRecording && (
                <div className="flex items-end gap-2 p-3">
                    {/* Emoji picker */}
                    <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="flex-shrink-0">
                                <Smile className="w-5 h-5" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent side="top" align="start" className="w-auto p-0 border-0">
                            <EmojiPicker
                                theme={theme === 'dark' ? Theme.DARK : Theme.LIGHT}
                                onEmojiClick={handleEmojiSelect}
                                width={350}
                                height={400}
                            />
                        </PopoverContent>
                    </Popover>

                    {/* GIF picker */}
                    <Popover open={showGiphyPicker} onOpenChange={setShowGiphyPicker}>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="flex-shrink-0">
                                <Gift className="w-5 h-5" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent side="top" align="start" className="w-[400px] p-0">
                            <GiphyPicker onSelect={handleGifSelect} />
                        </PopoverContent>
                    </Popover>

                    {/* Attachment menu */}
                    <Popover open={showAttachMenu} onOpenChange={setShowAttachMenu}>
                        <PopoverTrigger asChild>
                            <Button variant="ghost" size="icon" className="flex-shrink-0">
                                <Paperclip className="w-5 h-5" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent side="top" className="w-auto p-2">
                            <div className="flex gap-4">
                                <label className="cursor-pointer flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-muted">
                                    <div className="w-12 h-12 rounded-full bg-purple-500 flex items-center justify-center">
                                        <ImageIcon className="w-6 h-6 text-white" />
                                    </div>
                                    <span className="text-xs">Photo</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => handleFileSelect(e, 'image')}
                                    />
                                </label>

                                <label className="cursor-pointer flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-muted">
                                    <div className="w-12 h-12 rounded-full bg-pink-500 flex items-center justify-center">
                                        <Video className="w-6 h-6 text-white" />
                                    </div>
                                    <span className="text-xs">Video</span>
                                    <input
                                        type="file"
                                        accept="video/*"
                                        className="hidden"
                                        onChange={(e) => handleFileSelect(e, 'video')}
                                    />
                                </label>

                                <label className="cursor-pointer flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-muted">
                                    <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
                                        <FileText className="w-6 h-6 text-white" />
                                    </div>
                                    <span className="text-xs">Document</span>
                                    <input
                                        type="file"
                                        accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                                        className="hidden"
                                        onChange={(e) => handleFileSelect(e, 'document')}
                                    />
                                </label>

                                <label className="cursor-pointer flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-muted">
                                    <div className="w-12 h-12 rounded-full bg-rose-500 flex items-center justify-center">
                                        <Camera className="w-6 h-6 text-white" />
                                    </div>
                                    <span className="text-xs">Camera</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        capture="environment"
                                        className="hidden"
                                        onChange={(e) => handleFileSelect(e, 'image')}
                                    />
                                </label>
                            </div>
                        </PopoverContent>
                    </Popover>

                    {/* Text input */}
                    <div className="flex-1 relative">
                        <Textarea
                            ref={textareaRef}
                            value={content}
                            onChange={(e) => {
                                setContent(e.target.value);
                                handleTyping();
                            }}
                            onKeyDown={handleKeyDown}
                            placeholder="Type a message"
                            className="min-h-[44px] max-h-[120px] resize-none py-3 pr-12"
                            rows={1}
                            disabled={isUploading}
                        />
                    </div>

                    {/* Send / Voice button */}
                    {content.trim() ? (
                        <Button
                            onClick={handleSend}
                            size="icon"
                            className="flex-shrink-0 bg-whatsapp-green hover:bg-whatsapp-teal"
                            disabled={isUploading}
                        >
                            <Send className="w-5 h-5" />
                        </Button>
                    ) : (
                        <Button
                            onClick={() => setIsRecording(true)}
                            variant="ghost"
                            size="icon"
                            className="flex-shrink-0"
                            disabled={isUploading}
                        >
                            <Mic className="w-5 h-5" />
                        </Button>
                    )}
                </div>
            )}

            {/* Hidden file input */}
            <input
                ref={fileInputRef}
                type="file"
                className="hidden"
            />
        </div>
    );
}
