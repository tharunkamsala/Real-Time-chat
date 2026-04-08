'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useChatStore } from '@/stores/chatStore';
import { useAuthStore } from '@/stores/authStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
    ChevronDown,
    Reply,
    Forward,
    Star,
    StarOff,
    Trash2,
    Copy,
    Check,
    CheckCheck,
    Clock,
    Play,
    Pause,
    Download,
} from 'lucide-react';
import { formatMessageTime, formatDuration, getInitials, cn } from '@/lib/utils';
import type { Message as MessageType } from '@/types';
import { EmojiReactions } from './EmojiReactions';

interface MessageProps {
    message: MessageType;
    isOwn: boolean;
    isFirstInGroup: boolean;
}

export function Message({ message, isOwn, isFirstInGroup }: MessageProps) {
    const { user } = useAuthStore();
    const {
        setReplyingTo,
        setForwardingMessage,
        starMessage,
        unstarMessage,
        deleteMessage,
        reactToMessage,
    } = useChatStore();

    const [showActions, setShowActions] = useState(false);
    const [showTimestamp, setShowTimestamp] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [audioProgress, setAudioProgress] = useState(0);
    const [audioDuration, setAudioDuration] = useState(message.media_duration || 0);
    const audioRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        setIsPlaying(false);
        setAudioProgress(0);
        setAudioDuration(message.media_duration || 0);
    }, [message.id, message.media_duration]);

    const handleStar = async () => {
        if (!user) return;
        if (message.is_starred) {
            await unstarMessage(message.id, user.id);
        } else {
            await starMessage(message.id, user.id);
        }
    };

    const handleDelete = async (forEveryone: boolean) => {
        await deleteMessage(message.id, forEveryone);
    };

    const handleCopy = () => {
        if (message.content) {
            navigator.clipboard.writeText(message.content);
        }
    };

    const handleReact = async (emoji: string) => {
        if (!user) return;
        await reactToMessage(message.id, user.id, emoji);
    };

    const getReadStatus = () => {
        if (!isOwn) return null;

        const reads = message.reads || [];
        const isRead = reads.some((r) => r.user_id !== user?.id);

        if (isRead) {
            return <CheckCheck className="w-4 h-4 text-blue-500" aria-label="Read" />;
        }
        // Treat persisted messages as delivered even if not yet read
        return <CheckCheck className="w-4 h-4 text-muted-foreground" aria-label="Delivered" />;
    };

    const getDetailedTimestamp = () => {
        const date = new Date(message.created_at);
        const time = formatMessageTime(date);
        const fullDate = date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });

        let status = 'Delivered';
        const reads = message.reads || [];
        if (reads.some((r) => r.user_id !== user?.id)) {
            status = 'Read';
        }

        return `${fullDate} at ${time} • ${status}`;
    };

    const renderContent = () => {
        switch (message.type) {
            case 'image':
                return (
                    <div className="relative max-w-[300px] rounded-lg overflow-hidden">
                        <Image
                            src={message.media_url || ''}
                            alt="Image"
                            width={300}
                            height={200}
                            className="w-full h-auto object-contain cursor-pointer hover:opacity-90 transition-opacity"
                            style={{ width: '100%', height: 'auto' }}
                        />
                        {message.content && (
                            <p className="mt-2 text-sm whitespace-pre-wrap break-words">{message.content}</p>
                        )}
                    </div>
                );

            case 'video':
                return (
                    <div className="relative max-w-[300px] rounded-lg overflow-hidden">
                        <video
                            src={message.media_url || ''}
                            controls
                            className="max-w-full rounded"
                            style={{ maxHeight: '300px' }}
                        />
                        {message.content && (
                            <p className="mt-2 text-sm whitespace-pre-wrap break-words">{message.content}</p>
                        )}
                    </div>
                );

            case 'voice':
            case 'audio': {
                const progressPercent = audioDuration ? (audioProgress / audioDuration) * 100 : 0;

                const togglePlay = () => {
                    const audio = audioRef.current;
                    if (!audio) return;
                    if (isPlaying) {
                        audio.pause();
                    } else {
                        audio.play();
                    }
                };

                const handleSeek = (value: number) => {
                    const audio = audioRef.current;
                    if (!audio) return;
                    const nextTime = (value / 100) * (audioDuration || audio.duration || 0);
                    audio.currentTime = nextTime;
                    setAudioProgress(nextTime);
                };

                return (
                    <div className="flex items-center gap-3 min-w-[240px]">
                        <audio
                            ref={audioRef}
                            src={message.media_url || ''}
                            onPlay={() => setIsPlaying(true)}
                            onPause={() => setIsPlaying(false)}
                            onEnded={() => {
                                setIsPlaying(false);
                                setAudioProgress(0);
                            }}
                            onLoadedMetadata={(e) => {
                                const duration = e.currentTarget.duration;
                                if (!Number.isNaN(duration)) {
                                    setAudioDuration(duration);
                                }
                            }}
                            onTimeUpdate={(e) => setAudioProgress(e.currentTarget.currentTime)}
                            className="hidden"
                        />
                        <button
                            onClick={togglePlay}
                            className="w-10 h-10 rounded-full bg-whatsapp-green text-white flex items-center justify-center flex-shrink-0"
                        >
                            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                        </button>
                        <div className="flex-1 min-w-[140px]">
                            <input
                                type="range"
                                min={0}
                                max={100}
                                step={1}
                                value={progressPercent}
                                onChange={(e) => handleSeek(Number(e.target.value))}
                                className="w-full accent-whatsapp-green"
                            />
                            <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-1">
                                <span>{formatDuration(audioProgress)}</span>
                                <span>{formatDuration(audioDuration || 0)}</span>
                            </div>
                        </div>
                        {message.media_url && (
                            <a
                                href={message.media_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-muted-foreground hover:text-foreground"
                                aria-label="Download audio"
                            >
                                <Download className="w-4 h-4" />
                            </a>
                        )}
                    </div>
                );
            }

            case 'document':
                return (
                    <a
                        href={message.media_url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                    >
                        <div className="w-10 h-10 rounded bg-whatsapp-teal text-white flex items-center justify-center flex-shrink-0">
                            <Download className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                                {message.media_name || 'Document'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {message.media_size ? `${(message.media_size / 1024).toFixed(1)} KB` : 'Document'}
                            </p>
                        </div>
                    </a>
                );

            case 'gif':
                return (
                    <div className="relative max-w-[250px] rounded-lg overflow-hidden">
                        <Image
                            src={message.media_url || ''}
                            alt="GIF"
                            width={250}
                            height={200}
                            className="w-full h-auto object-contain"
                            style={{ width: '100%', height: 'auto' }}
                            unoptimized
                        />
                    </div>
                );

            case 'system':
                return (
                    <div className="text-center">
                        <span className="bg-muted text-muted-foreground text-xs px-3 py-1 rounded-lg">
                            {message.content}
                        </span>
                    </div>
                );

            default:
                return (
                    <p className="text-sm whitespace-pre-wrap break-words">
                        {message.content}
                    </p>
                );
        }
    };

    if (message.type === 'system') {
        return (
            <div className="flex justify-center my-2">
                {renderContent()}
            </div>
        );
    }

    const reactions = message.reactions || [];
    const uniqueReactions = reactions.reduce((acc, r) => {
        if (!acc[r.emoji]) {
            acc[r.emoji] = { emoji: r.emoji, count: 0, users: [] };
        }
        acc[r.emoji].count++;
        acc[r.emoji].users.push(r.user?.full_name || 'User');
        return acc;
    }, {} as Record<string, { emoji: string; count: number; users: string[] }>);

    return (
        <div
            className={cn(
                'flex mb-1 px-2 group',
                isOwn ? 'justify-end' : 'justify-start'
            )}
            onMouseEnter={() => setShowActions(true)}
            onMouseLeave={() => setShowActions(false)}
        >
            {/* Avatar for received messages */}
            {!isOwn && isFirstInGroup && (
                <Avatar className="w-8 h-8 mr-2 mt-auto mb-1">
                    <AvatarImage src={message.sender?.avatar_url || ''} />
                    <AvatarFallback className="text-xs bg-whatsapp-teal text-white">
                        {getInitials(message.sender?.full_name || '')}
                    </AvatarFallback>
                </Avatar>
            )}
            {!isOwn && !isFirstInGroup && <div className="w-10" />}

            <div className="relative max-w-[70%] md:max-w-[60%]">
                {/* Reply preview */}
                {message.reply_to && (
                    <div className="mb-1">
                        <div className={cn(
                            'px-3 py-2 rounded-t-lg border-l-4 border-whatsapp-green',
                            isOwn ? 'bg-whatsapp-light/50' : 'bg-muted/50'
                        )}>
                            <p className="text-xs font-medium text-whatsapp-green">
                                {message.reply_to.sender?.full_name || 'Reply'}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                                {message.reply_to.content?.slice(0, 50)}
                            </p>
                        </div>
                    </div>
                )}

                {/* Message bubble */}
                <Popover open={showTimestamp} onOpenChange={setShowTimestamp}>
                    <PopoverTrigger asChild>
                        <div
                            className={cn(
                                'relative px-3 py-2 rounded-lg cursor-pointer',
                                isOwn
                                    ? 'bg-chat-sent rounded-br-sm'
                                    : 'bg-chat-received rounded-bl-sm',
                                isFirstInGroup && (isOwn ? 'message-tail-sent' : 'message-tail-received')
                            )}
                        >
                            {/* Forwarded indicator */}
                            {message.is_forwarded && (
                                <p className="text-xs text-muted-foreground italic mb-1 flex items-center gap-1">
                                    <Forward className="w-3 h-3" /> Forwarded
                                </p>
                            )}

                            {/* Sender name for group chats */}
                            {!isOwn && isFirstInGroup && (
                                <p className="text-xs font-medium text-whatsapp-teal mb-1">
                                    {message.sender?.full_name}
                                </p>
                            )}

                            {/* Content */}
                            {renderContent()}

                            {/* Footer: time + status */}
                            <div className={cn(
                                'flex items-center justify-end gap-1 mt-1',
                                message.type === 'text' ? '-mb-1' : ''
                            )}>
                                {message.is_edited && (
                                    <span className="text-[10px] text-muted-foreground">edited</span>
                                )}
                                {message.is_starred && (
                                    <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                                )}
                                {message.expires_at && (
                                    <Clock className="w-3 h-3 text-muted-foreground" />
                                )}
                                <span className="text-[10px] text-muted-foreground">
                                    {formatMessageTime(message.created_at)}
                                </span>
                                {getReadStatus()}
                            </div>

                            {/* Actions dropdown */}
                            <AnimatePresence>
                                {showActions && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        className={cn(
                                            'absolute top-1 z-10',
                                            isOwn ? 'left-0 -translate-x-full pr-1' : 'right-0 translate-x-full pl-1'
                                        )}
                                    >
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button className="p-1 rounded bg-background shadow-md hover:bg-muted">
                                                    <ChevronDown className="w-4 h-4" />
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align={isOwn ? 'start' : 'end'}>
                                                <DropdownMenuItem onClick={() => setReplyingTo(message)}>
                                                    <Reply className="w-4 h-4 mr-2" />
                                                    Reply
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => setForwardingMessage(message)}>
                                                    <Forward className="w-4 h-4 mr-2" />
                                                    Forward
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={handleStar}>
                                                    {message.is_starred ? (
                                                        <>
                                                            <StarOff className="w-4 h-4 mr-2" />
                                                            Unstar
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Star className="w-4 h-4 mr-2" />
                                                            Star
                                                        </>
                                                    )}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem onClick={handleCopy}>
                                                    <Copy className="w-4 h-4 mr-2" />
                                                    Copy
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                {isOwn && (
                                                    <DropdownMenuItem
                                                        onClick={() => handleDelete(true)}
                                                        className="text-destructive"
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-2" />
                                                        Delete for everyone
                                                    </DropdownMenuItem>
                                                )}
                                                <DropdownMenuItem
                                                    onClick={() => handleDelete(false)}
                                                    className="text-destructive"
                                                >
                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                    Delete for me
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </PopoverTrigger>
                    <PopoverContent side="top" className="w-auto p-2 text-xs">
                        {getDetailedTimestamp()}
                    </PopoverContent>
                </Popover>

                {/* Reactions */}
                {Object.keys(uniqueReactions).length > 0 && (
                    <div className={cn(
                        'flex flex-wrap gap-1 mt-1',
                        isOwn ? 'justify-end' : 'justify-start'
                    )}>
                        {Object.values(uniqueReactions).map((reaction) => (
                            <Popover key={reaction.emoji}>
                                <PopoverTrigger asChild>
                                    <button className="px-2 py-0.5 bg-muted rounded-full text-xs flex items-center gap-1 hover:bg-muted/80">
                                        {reaction.emoji}
                                        {reaction.count > 1 && <span>{reaction.count}</span>}
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent side="top" className="w-auto p-2">
                                    <p className="text-xs">{reaction.users.join(', ')}</p>
                                </PopoverContent>
                            </Popover>
                        ))}
                    </div>
                )}

                {/* Emoji reaction picker */}
                {showActions && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn(
                            'absolute bottom-full mb-1',
                            isOwn ? 'right-0' : 'left-10'
                        )}
                    >
                        <EmojiReactions onSelect={handleReact} />
                    </motion.div>
                )}
            </div>
        </div>
    );
}
