'use client';

import { useState } from 'react';
import { useNotifications, useBackup, useMessageSearch } from '@/hooks/useFeatures';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
    Bell,
    Download,
    Search,
    MessageCircle,
    Settings,
    Shield,
    Share2,
    Eye,
    MoreVertical,
} from 'lucide-react';
import { requestNotificationPermission, scheduleNotification } from '@/lib/messageFeatures';

export default function FeaturesPage() {
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchType, setSearchType] = useState<string>('');

    const { permission, requestPermission } = useNotifications();
    const { backupLoading, createBackup, lastBackup } = useBackup();
    const { search, results, loading } = useMessageSearch();

    const handleSearch = async () => {
        if (searchQuery.trim()) {
            await search({ query: searchQuery, messageType: searchType || undefined });
        }
    };

    return (
        <div className="space-y-6 p-6 max-w-4xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold">WhisperWeb Features</h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                    Explore all the powerful features available in WhisperWeb
                </p>
            </div>

            {/* Message Formatting */}
            <FeatureCard
                icon={<MessageCircle className="w-5 h-5" />}
                title="Message Formatting"
                description="Format your messages with bold, italic, code blocks, and more"
                features={[
                    '**Bold text** - Wrap with **',
                    '*Italic text* - Wrap with *',
                    '~~Strikethrough~~ - Wrap with ~~',
                    '`Code` - Wrap with backticks',
                    '> Quote text - Start with >',
                ]}
            />

            {/* Link Previews */}
            <FeatureCard
                icon={<Share2 className="w-5 h-5" />}
                title="Link Previews"
                description="Automatically generate previews for shared links"
                features={['Title & description extraction', 'Open Graph support', 'Image previews', 'Domain info']}
            />

            {/* Message Search */}
            <div className="border rounded-lg p-6 dark:border-gray-700">
                <div className="flex items-start gap-4">
                    <Search className="w-5 h-5 mt-1 text-blue-500" />
                    <div className="flex-1">
                        <h2 className="text-xl font-semibold">Message Search</h2>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Search through all your messages with powerful filters
                        </p>

                        <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
                            <DialogTrigger asChild>
                                <Button className="mt-4">Try Search</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Search Messages</DialogTitle>
                                </DialogHeader>

                                <div className="space-y-4">
                                    <Input
                                        placeholder="Search query..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                                    />

                                    <select
                                        value={searchType}
                                        onChange={(e) => setSearchType(e.target.value)}
                                        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700"
                                    >
                                        <option value="">All message types</option>
                                        <option value="text">Text</option>
                                        <option value="image">Images</option>
                                        <option value="video">Videos</option>
                                        <option value="voice">Voice messages</option>
                                    </select>

                                    <Button onClick={handleSearch} disabled={loading} className="w-full">
                                        {loading ? 'Searching...' : 'Search'}
                                    </Button>

                                    {results.length > 0 && (
                                        <div className="space-y-2 mt-4">
                                            <p className="text-sm font-semibold">Found {results.length} results</p>
                                            {results.slice(0, 5).map((msg: any) => (
                                                <div
                                                    key={msg.id}
                                                    className="p-2 rounded bg-gray-50 dark:bg-gray-800 text-sm"
                                                >
                                                    <p className="font-medium">{msg.sender?.full_name}</p>
                                                    <p className="text-gray-600 dark:text-gray-400 line-clamp-2">
                                                        {msg.content}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
            </div>

            {/* Notifications */}
            <div className="border rounded-lg p-6 dark:border-gray-700">
                <div className="flex items-start gap-4">
                    <Bell className="w-5 h-5 mt-1 text-green-500" />
                    <div className="flex-1">
                        <h2 className="text-xl font-semibold">Push Notifications</h2>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Get notified when you receive new messages
                        </p>
                        <p className="text-sm text-gray-500 mt-2">
                            Status: <span className="font-semibold">{permission}</span>
                        </p>

                        <div className="flex gap-2 mt-4">
                            {permission !== 'granted' && (
                                <Button onClick={requestPermission} variant="outline">
                                    Enable Notifications
                                </Button>
                            )}
                            {permission === 'granted' && (
                                <Button
                                    onClick={() => scheduleNotification('Test notification', { body: 'Notifications working!' })}
                                    variant="outline"
                                >
                                    Send Test
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Backup & Export */}
            <div className="border rounded-lg p-6 dark:border-gray-700">
                <div className="flex items-start gap-4">
                    <Download className="w-5 h-5 mt-1 text-purple-500" />
                    <div className="flex-1">
                        <h2 className="text-xl font-semibold">Backup & Export</h2>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            Download a backup of all your chats and messages
                        </p>

                        {lastBackup && (
                            <p className="text-sm text-gray-500 mt-2">
                                Last backup: {lastBackup.toLocaleString()}
                            </p>
                        )}

                        <div className="flex gap-2 mt-4">
                            <Button
                                onClick={() => createBackup('full')}
                                disabled={backupLoading}
                                variant="outline"
                            >
                                {backupLoading ? 'Creating...' : 'Full Backup'}
                            </Button>
                            <Button
                                onClick={() => createBackup('incremental')}
                                disabled={backupLoading}
                                variant="outline"
                            >
                                {backupLoading ? 'Creating...' : 'Incremental'}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Other Features Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FeatureCard
                    icon={<Eye className="w-5 h-5" />}
                    title="Status Updates"
                    description="Share photos and videos that disappear after 24 hours"
                    features={['24-hour expiration', 'View status', 'React to stories']}
                    small
                />

                <FeatureCard
                    icon={<MessageCircle className="w-5 h-5" />}
                    title="Message Polls"
                    description="Create and vote on quick polls in chats"
                    features={['Multiple choice', 'Real-time results', 'Vote tracking']}
                    small
                />

                <FeatureCard
                    icon={<Settings className="w-5 h-5" />}
                    title="Chat Categories"
                    description="Organize chats into custom folders with colors"
                    features={['Custom colors', 'Auto-categorize', 'Easy filtering']}
                    small
                />

                <FeatureCard
                    icon={<Shield className="w-5 h-5" />}
                    title="Blocking & Reports"
                    description="Control who can message you and report inappropriate content"
                    features={['Block users', 'Report abuse', 'Privacy control']}
                    small
                />
            </div>

            {/* Coming Soon Features */}
            <div className="border border-dashed rounded-lg p-6 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                <h2 className="text-xl font-semibold mb-4">Coming Soon</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                        'Message Threads',
                        'Scheduled Messages',
                        'Custom Stickers',
                        'Call Recording',
                        'Chat Translation',
                        'Advanced Call Features',
                    ].map((feature) => (
                        <div key={feature} className="flex items-center gap-2 p-2 rounded bg-white dark:bg-gray-800">
                            <MoreVertical className="w-4 h-4 text-gray-400" />
                            <span className="text-sm">{feature}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

interface FeatureCardProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    features: string[];
    small?: boolean;
}

function FeatureCard({ icon, title, description, features, small }: FeatureCardProps) {
    return (
        <div className={`border rounded-lg p-6 dark:border-gray-700 ${small ? '' : ''}`}>
            <div className="flex items-start gap-4">
                <div className="text-blue-500">{icon}</div>
                <div className="flex-1">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="text-gray-600 dark:text-gray-400 mt-1 text-sm">{description}</p>

                    {!small && (
                        <ul className="mt-4 space-y-1">
                            {features.map((feature, idx) => (
                                <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                                    {feature}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}
