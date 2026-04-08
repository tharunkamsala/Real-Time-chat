import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatMessageTime(date: Date | string): string {
    const d = new Date(date);
    return format(d, 'HH:mm');
}

export function formatChatTime(date: Date | string): string {
    const d = new Date(date);

    if (isToday(d)) {
        return format(d, 'HH:mm');
    }

    if (isYesterday(d)) {
        return 'Yesterday';
    }

    return format(d, 'dd/MM/yyyy');
}

export function formatLastSeen(date: Date | string): string {
    const d = new Date(date);

    if (isToday(d)) {
        return `today at ${format(d, 'HH:mm')}`;
    }

    if (isYesterday(d)) {
        return `yesterday at ${format(d, 'HH:mm')}`;
    }

    return format(d, 'dd/MM/yyyy HH:mm');
}

export function formatRelativeTime(date: Date | string): string {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getInitials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

export function generateRoomName(): string {
    return `room-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
