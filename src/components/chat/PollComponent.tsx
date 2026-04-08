'use client';

import { Poll as PollType } from '@/types';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle2 } from 'lucide-react';

interface PollComponentProps {
    poll: PollType;
    onVote?: (optionId: string) => void;
    disabled?: boolean;
}

export function PollComponent({ poll, onVote, disabled }: PollComponentProps) {
    const [selectedOptions, setSelectedOptions] = useState<string[]>([]);

    const handleVote = (optionId: string) => {
        if (disabled) return;

        if (poll.allow_multiple) {
            setSelectedOptions((prev) =>
                prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
            );
        } else {
            setSelectedOptions([optionId]);
            onVote?.(optionId);
        }
    };

    const handleSubmit = () => {
        if (selectedOptions.length > 0 && poll.allow_multiple) {
            selectedOptions.forEach((optionId) => onVote?.(optionId));
        }
    };

    const totalVotes = poll.total_votes || 0;

    return (
        <div className="space-y-3 mt-2 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 max-w-sm">
            <h3 className="font-semibold text-gray-900 dark:text-white">{poll.question}</h3>

            <div className="space-y-2">
                {poll.options?.map((option) => {
                    const percentage =
                        totalVotes > 0 ? Math.round(((option.vote_count || 0) / totalVotes) * 100) : 0;
                    const isSelected = selectedOptions.includes(option.id);

                    return (
                        <button
                            key={option.id}
                            type="button"
                            onClick={() => handleVote(option.id)}
                            disabled={disabled}
                            className="w-full text-left"
                            aria-pressed={isSelected ? 'true' : 'false'}
                            aria-label={`Vote for ${option.option_text}`}
                        >
                            <div
                                className={`relative p-2 rounded border-2 transition-colors ${
                                    isSelected
                                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
                                } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                                        {option.option_text}
                                    </span>
                                    <span className="text-xs text-gray-600 dark:text-gray-400">
                                        {percentage}%
                                    </span>
                                </div>

                                {/* Progress bar */}
                                <div className="mt-1 h-1 bg-gray-300 dark:bg-gray-600 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-blue-500 transition-all"
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>

                                {/* Selected indicator */}
                                {isSelected && !disabled && (
                                    <CheckCircle2 className="absolute top-2 right-2 w-4 h-4 text-blue-500" />
                                )}
                            </div>
                        </button>
                    );
                })}
            </div>

            {poll.allow_multiple && selectedOptions.length > 0 && !disabled && (
                <Button onClick={handleSubmit} size="sm" className="w-full">
                    Vote
                </Button>
            )}

            <div className="text-xs text-gray-600 dark:text-gray-400 text-center">
                {totalVotes} vote{totalVotes !== 1 ? 's' : ''}
            </div>
        </div>
    );
}
