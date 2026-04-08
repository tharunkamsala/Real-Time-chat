'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Mic, X, Send, Trash2 } from 'lucide-react';
import { formatDuration } from '@/lib/utils';

interface VoiceRecorderProps {
    onComplete: (audioBlob: Blob, duration: number) => void;
    onCancel: () => void;
}

export function VoiceRecorder({ onComplete, onCancel }: VoiceRecorderProps) {
    const [isRecording, setIsRecording] = useState(true);
    const [duration, setDuration] = useState(0);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<NodeJS.Timeout>();

    useEffect(() => {
        startRecording();

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
                mediaRecorderRef.current.stop();
            }
        };
    }, []);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                setAudioBlob(blob);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);

            // Start timer
            timerRef.current = setInterval(() => {
                setDuration(prev => prev + 1);
            }, 1000);
        } catch (error) {
            console.error('Error accessing microphone:', error);
            onCancel();
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (timerRef.current) {
                clearInterval(timerRef.current);
            }
        }
    };

    const handleSend = () => {
        if (audioBlob) {
            onComplete(audioBlob, duration);
        }
    };

    const handleDelete = () => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
        }
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
        }
        onCancel();
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="flex items-center gap-4 p-4 bg-card"
        >
            {/* Delete button */}
            <Button variant="ghost" size="icon" onClick={handleDelete}>
                <Trash2 className="w-5 h-5 text-destructive" />
            </Button>

            {/* Recording indicator */}
            <div className="flex-1 flex items-center gap-3">
                <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-destructive/20 flex items-center justify-center">
                        <Mic className="w-6 h-6 text-destructive" />
                    </div>
                    {isRecording && (
                        <motion.div
                            animate={{ scale: [1, 1.5, 1] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                            className="absolute inset-0 rounded-full bg-destructive/30"
                        />
                    )}
                </div>

                {/* Waveform visualization */}
                <div className="flex-1 flex items-center gap-0.5 h-10">
                    {Array.from({ length: 40 }).map((_, i) => (
                        <motion.div
                            key={i}
                            animate={isRecording ? {
                                height: [4, Math.random() * 30 + 5, 4],
                            } : {}}
                            transition={{
                                repeat: Infinity,
                                duration: 0.5,
                                delay: i * 0.02,
                            }}
                            className="w-1 bg-destructive rounded-full"
                            style={{ height: isRecording ? undefined : '4px' }}
                        />
                    ))}
                </div>

                {/* Duration */}
                <span className="text-sm font-mono text-muted-foreground min-w-[50px]">
                    {formatDuration(duration)}
                </span>
            </div>

            {/* Action buttons */}
            {isRecording ? (
                <Button
                    onClick={stopRecording}
                    size="icon"
                    className="bg-whatsapp-green hover:bg-whatsapp-teal"
                >
                    <X className="w-5 h-5" />
                </Button>
            ) : (
                <Button
                    onClick={handleSend}
                    size="icon"
                    className="bg-whatsapp-green hover:bg-whatsapp-teal"
                >
                    <Send className="w-5 h-5" />
                </Button>
            )}
        </motion.div>
    );
}
