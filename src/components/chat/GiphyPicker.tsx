'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Loader2 } from 'lucide-react';
import { GiphyFetch } from '@giphy/js-fetch-api';

interface GiphyPickerProps {
    onSelect: (gifUrl: string) => void;
}

interface GifResult {
    id: string;
    images: {
        fixed_height: {
            url: string;
            width: string;
            height: string;
        };
        original: {
            url: string;
        };
    };
    title: string;
}

export function GiphyPicker({ onSelect }: GiphyPickerProps) {
    const [query, setQuery] = useState('');
    const [gifs, setGifs] = useState<GifResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchGifs = useCallback(async (searchQuery: string) => {
        const apiKey = process.env.NEXT_PUBLIC_GIPHY_API_KEY;
        if (!apiKey) {
            console.error('Giphy API key not configured');
            return;
        }

        setIsLoading(true);
        try {
            const gf = new GiphyFetch(apiKey);
            const result = searchQuery
                ? await gf.search(searchQuery, { limit: 20 })
                : await gf.trending({ limit: 20 });

            setGifs(result.data as unknown as GifResult[]);
        } catch (error) {
            console.error('Error fetching GIFs:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Fetch trending on mount
    useEffect(() => {
        fetchGifs('');
    }, [fetchGifs]);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => {
            fetchGifs(query);
        }, 500);

        return () => clearTimeout(timer);
    }, [query, fetchGifs]);

    return (
        <div className="h-[400px] flex flex-col">
            {/* Search */}
            <div className="p-3 border-b border-border">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search GIFs"
                        className="pl-9"
                    />
                </div>
            </div>

            {/* GIF grid */}
            <ScrollArea className="flex-1">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-2 p-3">
                        {gifs.map((gif) => (
                            <button
                                key={gif.id}
                                onClick={() => onSelect(gif.images.original.url)}
                                className="relative aspect-video rounded-lg overflow-hidden hover:opacity-80 transition-opacity"
                            >
                                <Image
                                    src={gif.images.fixed_height.url}
                                    alt={gif.title}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                />
                            </button>
                        ))}
                    </div>
                )}
            </ScrollArea>

            {/* Powered by Giphy */}
            <div className="p-2 border-t border-border text-center">
                <span className="text-xs text-muted-foreground">Powered by GIPHY</span>
            </div>
        </div>
    );
}
