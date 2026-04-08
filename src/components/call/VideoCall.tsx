'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useCallStore } from '@/stores/callStore';
import { useAuthStore } from '@/stores/authStore';
import {
    LiveKitRoom,
    VideoConference,
    GridLayout,
    ParticipantTile,
    useTracks,
    RoomAudioRenderer,
    ControlBar,
} from '@livekit/components-react';
import '@livekit/components-styles';
import { Track } from 'livekit-client';
import { Button } from '@/components/ui/button';
import {
    Mic,
    MicOff,
    Video as VideoIcon,
    VideoOff,
    PhoneOff,
    Monitor,
    MonitorOff,
    Users,
    Maximize,
    Minimize,
} from 'lucide-react';
import { formatDuration } from '@/lib/utils';

function VideoCallContent() {
    const tracks = useTracks(
        [
            { source: Track.Source.Camera, withPlaceholder: true },
            { source: Track.Source.ScreenShare, withPlaceholder: false },
        ],
        { onlySubscribed: false }
    );

    return (
        <GridLayout tracks={tracks} style={{ height: 'calc(100vh - 120px)' }}>
            <ParticipantTile />
        </GridLayout>
    );
}

export function VideoCall() {
    const { user } = useAuthStore();
    const {
        currentCall,
        livekitToken,
        isMuted,
        isVideoEnabled,
        isScreenSharing,
        toggleMute,
        toggleVideo,
        toggleScreenShare,
        endCall,
    } = useCallStore();

    const [duration, setDuration] = useState(0);
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Call duration timer
    useEffect(() => {
        if (!currentCall?.started_at) return;

        const startTime = new Date(currentCall.started_at).getTime();

        const timer = setInterval(() => {
            setDuration(Math.floor((Date.now() - startTime) / 1000));
        }, 1000);

        return () => clearInterval(timer);
    }, [currentCall?.started_at]);

    // Poll to check if call was ended by the other user
    useEffect(() => {
        if (!currentCall) return;

        const { createClient } = require('@/lib/supabase/client');
        const supabase = createClient();

        const checkCallStatus = async () => {
            const { data: call } = await supabase
                .from('calls')
                .select('status')
                .eq('id', currentCall.id)
                .single();

            if (call && call.status === 'ended') {
                console.log('Call was ended by other user');
                endCall(currentCall.id);
            }
        };

        const pollInterval = setInterval(checkCallStatus, 2000);

        return () => clearInterval(pollInterval);
    }, [currentCall, endCall]);

    const handleEndCall = async () => {
        if (currentCall) {
            await endCall(currentCall.id);
        }
    };

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            setIsFullscreen(true);
        } else {
            document.exitFullscreen();
            setIsFullscreen(false);
        }
    };

    if (!currentCall || !livekitToken || !user) {
        return null;
    }

    const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;
    if (!livekitUrl) {
        console.error('LiveKit URL not configured');
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex flex-col"
        >
            {/* Header */}
            <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-full">
                        <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        <span className="text-white text-sm font-medium">
                            {formatDuration(duration)}
                        </span>
                    </div>
                    {currentCall.chat?.name && (
                        <span className="text-white font-medium">
                            {currentCall.chat.name}
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleFullscreen}
                        className="text-white hover:bg-white/20"
                    >
                        {isFullscreen ? (
                            <Minimize className="w-5 h-5" />
                        ) : (
                            <Maximize className="w-5 h-5" />
                        )}
                    </Button>
                    <div className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded-full">
                        <Users className="w-4 h-4 text-white" />
                        <span className="text-white text-sm">
                            {currentCall.participants?.filter(p => p.status === 'joined').length || 1}
                        </span>
                    </div>
                </div>
            </div>

            {/* E2E encryption badge */}
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-10">
                <span className="bg-black/40 text-white/70 text-xs px-3 py-1 rounded-full">
                    🔒 End-to-end encrypted
                </span>
            </div>

            {/* LiveKit Room */}
            <LiveKitRoom
                token={livekitToken}
                serverUrl={livekitUrl}
                connect={true}
                video={currentCall.type === 'video'}
                audio={true}
                className="flex-1"
                data-lk-theme="default"
            >
                <VideoCallContent />
                <RoomAudioRenderer />
            </LiveKitRoom>

            {/* Control bar */}
            <motion.div
                initial={{ y: 100 }}
                animate={{ y: 0 }}
                className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent"
            >
                <div className="flex items-center justify-center gap-4">
                    {/* Mute */}
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={toggleMute}
                        className={`w-14 h-14 rounded-full flex items-center justify-center ${isMuted ? 'bg-red-500' : 'bg-white/20'
                            }`}
                    >
                        {isMuted ? (
                            <MicOff className="w-6 h-6 text-white" />
                        ) : (
                            <Mic className="w-6 h-6 text-white" />
                        )}
                    </motion.button>

                    {/* Video toggle */}
                    {currentCall.type === 'video' && (
                        <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={toggleVideo}
                            className={`w-14 h-14 rounded-full flex items-center justify-center ${!isVideoEnabled ? 'bg-red-500' : 'bg-white/20'
                                }`}
                        >
                            {isVideoEnabled ? (
                                <VideoIcon className="w-6 h-6 text-white" />
                            ) : (
                                <VideoOff className="w-6 h-6 text-white" />
                            )}
                        </motion.button>
                    )}

                    {/* Screen share */}
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={toggleScreenShare}
                        className={`w-14 h-14 rounded-full flex items-center justify-center ${isScreenSharing ? 'bg-whatsapp-green' : 'bg-white/20'
                            }`}
                    >
                        {isScreenSharing ? (
                            <MonitorOff className="w-6 h-6 text-white" />
                        ) : (
                            <Monitor className="w-6 h-6 text-white" />
                        )}
                    </motion.button>

                    {/* End call */}
                    <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleEndCall}
                        className="w-14 h-14 rounded-full bg-red-500 flex items-center justify-center shadow-lg shadow-red-500/30"
                    >
                        <PhoneOff className="w-6 h-6 text-white" />
                    </motion.button>
                </div>
            </motion.div>
        </motion.div>
    );
}
