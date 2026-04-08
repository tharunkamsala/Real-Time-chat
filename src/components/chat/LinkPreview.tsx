'use client';

import { LinkPreview as LinkPreviewType } from '@/types';
import { formatDomain } from '@/lib/linkPreview';
import { Globe } from 'lucide-react';
import Image from 'next/image';

interface LinkPreviewProps {
    preview: LinkPreviewType;
}

export function LinkPreviewCard({ preview }: LinkPreviewProps) {
    return (
        <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block max-w-sm mt-2 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow bg-white dark:bg-gray-900"
        >
            {preview.image_url && (
                <div className="relative w-full h-40">
                    <Image
                        src={preview.image_url}
                        alt={preview.title || 'Preview'}
                        fill
                        className="object-cover"
                        onError={(e) => {
                            e.currentTarget.style.display = 'none';
                        }}
                    />
                </div>
            )}

            <div className="p-3">
                {preview.title && (
                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white line-clamp-2">
                        {preview.title}
                    </h3>
                )}

                {preview.description && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mt-1">
                        {preview.description}
                    </p>
                )}

                <div className="flex items-center gap-1 mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <Globe className="w-3 h-3" />
                    <span>{formatDomain(preview.domain || '')}</span>
                </div>
            </div>
        </a>
    );
}
