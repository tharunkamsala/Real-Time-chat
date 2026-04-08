'use client';

import { motion } from 'framer-motion';
import { useCallStore } from '@/stores/callStore';
import { useAuthStore } from '@/stores/authStore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import { getInitials } from '@/lib/utils';

export function CallRinging() {
    const { user } = useAuthStore();
    const { incomingCall, acceptCall, declineCall } = useCallStore();

    if (!incomingCall || !user) return null;

    const callerName = incomingCall.initiator?.full_name || 'Unknown';
    const callerAvatar = incomingCall.initiator?.avatar_url;
    const isVideo = incomingCall.type === 'video';

    const handleAccept = () => {
        acceptCall(incomingCall.id, user.id);
    };

    const handleDecline = () => {
        declineCall(incomingCall.id, user.id);
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-gradient-to-b from-whatsapp-dark to-black flex flex-col items-center justify-center"
        >
            {/* Pulsing ring effect */}
            <div className="relative mb-8">
                <motion.div
                    animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute inset-0 rounded-full bg-whatsapp-green"
                />
                <motion.div
                    animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0, 0.3] }}
                    transition={{ repeat: Infinity, duration: 2, delay: 0.5 }}
                    className="absolute inset-0 rounded-full bg-whatsapp-green"
                />
                <Avatar className="w-32 h-32 border-4 border-white/20 relative z-10">
                    <AvatarImage src={callerAvatar || ''} />
                    <AvatarFallback className="text-4xl bg-whatsapp-teal text-white">
                        {getInitials(callerName)}
                    </AvatarFallback>
                </Avatar>
            </div>

            {/* Caller info */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mb-12"
            >
                <h2 className="text-2xl font-bold text-white mb-2">{callerName}</h2>
                <div className="flex items-center justify-center gap-2 text-white/70">
                    {isVideo ? <Video className="w-5 h-5" /> : <Phone className="w-5 h-5" />}
                    <span className="text-lg">
                        Incoming {isVideo ? 'video' : 'voice'} call...
                    </span>
                </div>
            </motion.div>

            {/* E2E encryption notice */}
            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="text-white/50 text-sm mb-8"
            >
                🔒 End-to-end encrypted
            </motion.p>

            {/* Action buttons */}
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex gap-12"
            >
                {/* Decline */}
                <div className="flex flex-col items-center gap-2">
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleDecline}
                        className="w-16 h-16 rounded-full bg-red-500 flex items-center justify-center shadow-lg shadow-red-500/30"
                    >
                        <PhoneOff className="w-8 h-8 text-white" />
                    </motion.button>
                    <span className="text-white/70 text-sm">Decline</span>
                </div>

                {/* Accept */}
                <div className="flex flex-col items-center gap-2">
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleAccept}
                        className="w-16 h-16 rounded-full bg-whatsapp-green flex items-center justify-center shadow-lg shadow-whatsapp-green/30"
                    >
                        {isVideo ? (
                            <Video className="w-8 h-8 text-white" />
                        ) : (
                            <Phone className="w-8 h-8 text-white" />
                        )}
                    </motion.button>
                    <span className="text-white/70 text-sm">Accept</span>
                </div>
            </motion.div>
        </motion.div>
    );
}
