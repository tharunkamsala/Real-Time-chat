'use client';

import { StatusUpdate as StatusUpdateType } from '@/types';
import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Eye, MoreVertical } from 'lucide-react';
import Image from 'next/image';
import { getStatusTimeRemaining, isStatusExpired } from '@/lib/messageFeatures';

interface StatusViewerProps {
    statuses: StatusUpdateType[];
    currentIndex: number;
    onClose: () => void;
    onPrev: () => void;
    onNext: () => void;
}

export function StatusViewer({
    statuses,
    currentIndex,
    onClose,
    onPrev,
    onNext,
}: StatusViewerProps) {
    const [showMenu, setShowMenu] = useState(false);
    const currentStatus = statuses[currentIndex];

    if (!currentStatus || isStatusExpired(currentStatus.expires_at)) {
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 flex items-center justify-center"
            onClick={onClose}
            aria-label="Status viewer"
            role="presentation"
        >
            <AnimatePresence mode="wait">
                <motion.div
                    key={currentStatus.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative w-full h-full max-w-2xl max-h-screen flex items-center justify-center"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Status content"
                >
                    {/* Media */}
                    {currentStatus.media_url && (
                        <div className="relative w-full h-full">
                            {currentStatus.media_type === 'video' ? (
                                <video
                                    src={currentStatus.media_url}
                                    className="w-full h-full object-contain"
                                    controls
                                    autoPlay
                                />
                            ) : (
                                <Image
                                    src={currentStatus.media_url}
                                    alt="Status"
                                    fill
                                    className="object-contain"
                                    priority
                                />
                            )}
                        </div>
                    )}

                    {/* Content overlay */}
                    {currentStatus.content && !currentStatus.media_url && (
                        <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 p-8">
                            <p className="text-white text-4xl font-bold text-center">
                                {currentStatus.content}
                            </p>
                        </div>
                    )}

                    {/* Header - User info & time */}
                    <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/50 to-transparent text-white">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                {currentStatus.user?.avatar_url && (
                                    <Image
                                        src={currentStatus.user.avatar_url}
                                        alt={currentStatus.user.full_name || ''}
                                        width={40}
                                        height={40}
                                        className="w-10 h-10 rounded-full object-cover"
                                    />
                                )}
                                <div>
                                    <p className="font-semibold">
                                        {currentStatus.user?.full_name || 'Anonymous'}
                                    </p>
                                    <p className="text-sm text-gray-300">
                                        {getStatusTimeRemaining(currentStatus.expires_at)}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => setShowMenu(!showMenu)}
                                className="p-2 hover:bg-white/20 rounded-lg transition"
                                aria-label="Open status options"
                            >
                                <MoreVertical className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Progress bars for multiple statuses */}
                        {statuses.length > 1 && (
                            <div className="flex gap-1 mt-3">
                                {statuses.map((_, index) => (
                                    <div key={index} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
                                        <motion.div
                                            className="h-full bg-white"
                                            initial={{ width: index < currentIndex ? '100%' : '0%' }}
                                            animate={{ width: index === currentIndex ? '100%' : index < currentIndex ? '100%' : '0%' }}
                                            transition={{ duration: 5 }}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Footer - Views & reactions */}
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/50 to-transparent text-white">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-sm">
                                <Eye className="w-4 h-4" />
                                <span>{currentStatus.view_count || 0} views</span>
                            </div>

                            {/* Reactions */}
                            {currentStatus.reactions && currentStatus.reactions.length > 0 && (
                                <div className="flex gap-1">
                                    {currentStatus.reactions.map((reaction) => (
                                        <div
                                            key={reaction.id}
                                            className="bg-white/20 px-2 py-1 rounded-full text-sm"
                                        >
                                            {reaction.emoji}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Navigation buttons */}
                    {currentIndex > 0 && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onPrev();
                            }}
                            className="absolute left-4 top-1/2 -translate-y-1/2 p-2 hover:bg-white/20 rounded-full transition text-white"
                            aria-label="Previous status"
                        >
                            <ChevronLeft className="w-6 h-6" />
                        </button>
                    )}

                    {currentIndex < statuses.length - 1 && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onNext();
                            }}
                            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 hover:bg-white/20 rounded-full transition text-white"
                            aria-label="Next status"
                        >
                            <ChevronRight className="w-6 h-6" />
                        </button>
                    )}

                    {/* Close button */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition text-white"
                        aria-label="Close status viewer"
                    >
                        ✕
                    </button>
                </motion.div>
            </AnimatePresence>
        </motion.div>
    );
}
