'use client';

import { ChatCategory } from '@/types';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, Edit2 } from 'lucide-react';
import { DEFAULT_CATEGORY_COLORS, getRandomCategoryColor } from '@/lib/messageFeatures';

interface ChatCategoriesProps {
    categories: ChatCategory[];
    onAddCategory?: (name: string, color: string) => void;
    onDeleteCategory?: (categoryId: string) => void;
    onUpdateCategory?: (categoryId: string, name: string, color: string) => void;
}

export function ChatCategoriesManager({
    categories,
    onAddCategory,
    onDeleteCategory,
    onUpdateCategory,
}: ChatCategoriesProps) {
    const [open, setOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [selectedColor, setSelectedColor] = useState(getRandomCategoryColor());

    const handleAdd = () => {
        if (name.trim()) {
            onAddCategory?.(name, selectedColor);
            setName('');
            setSelectedColor(getRandomCategoryColor());
            setOpen(false);
        }
    };

    const handleUpdate = (categoryId: string) => {
        if (name.trim()) {
            onUpdateCategory?.(categoryId, name, selectedColor);
            setEditingId(null);
            setName('');
            setSelectedColor(getRandomCategoryColor());
        }
    };

    const startEdit = (category: ChatCategory) => {
        setEditingId(category.id);
        setName(category.name);
        setSelectedColor(category.color || getRandomCategoryColor());
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2" aria-label="Manage chat categories">
                    <Plus className="w-4 h-4" />
                    Categories
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Manage Chat Categories</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Add new category form */}
                    {editingId === null && (
                        <div className="space-y-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                            <h3 className="font-semibold text-sm">Add New Category</h3>
                            <Input
                                placeholder="Category name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && handleAdd()}
                            />

                            {/* Color picker */}
                            <div className="grid grid-cols-6 gap-2">
                                {DEFAULT_CATEGORY_COLORS.map((color) => (
                                    <button
                                        key={color}
                                        type="button"
                                        onClick={() => setSelectedColor(color)}
                                        className={`w-8 h-8 rounded-full transition-transform ${
                                            selectedColor === color ? 'ring-2 ring-offset-2 scale-110' : ''
                                        }`}
                                        style={{ backgroundColor: color }}
                                        title={color}
                                        aria-label={`Select color ${color}`}
                                        aria-pressed={selectedColor === color}
                                    />
                                ))}
                            </div>

                            <Button onClick={handleAdd} className="w-full" size="sm" aria-label="Add category">
                                Add Category
                            </Button>
                        </div>
                    )}

                    {/* List existing categories */}
                    <div className="space-y-2">
                        <h3 className="font-semibold text-sm">Your Categories</h3>
                        {categories.length === 0 ? (
                            <p className="text-sm text-gray-600 dark:text-gray-400 text-center py-4">
                                No categories yet
                            </p>
                        ) : (
                            categories.map((category) =>
                                editingId === category.id ? (
                                    <div key={category.id} className="space-y-2 p-2 rounded border border-gray-300 dark:border-gray-600">
                                        <Input
                                            placeholder="Category name"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                        />

                                        <div className="grid grid-cols-6 gap-2">
                                            {DEFAULT_CATEGORY_COLORS.map((color) => (
                                                <button
                                                    key={color}
                                                    type="button"
                                                    onClick={() => setSelectedColor(color)}
                                                    className={`w-6 h-6 rounded-full transition-transform ${
                                                        selectedColor === color ? 'ring-2 ring-offset-1 scale-105' : ''
                                                    }`}
                                                    style={{ backgroundColor: color }}
                                                    aria-label={`Select color ${color}`}
                                                    aria-pressed={selectedColor === color}
                                                />
                                            ))}
                                        </div>

                                        <div className="flex gap-2">
                                            <Button
                                                onClick={() => handleUpdate(category.id)}
                                                size="sm"
                                                className="flex-1"
                                                aria-label="Save category"
                                            >
                                                Save
                                            </Button>
                                            <Button
                                                onClick={() => setEditingId(null)}
                                                size="sm"
                                                variant="outline"
                                                className="flex-1"
                                                aria-label="Cancel editing"
                                            >
                                                Cancel
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div
                                        key={category.id}
                                        className="flex items-center justify-between p-2 rounded border border-gray-300 dark:border-gray-600"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div
                                                className="w-3 h-3 rounded-full"
                                                style={{ backgroundColor: category.color }}
                                            />
                                            <span className="text-sm font-medium">{category.name}</span>
                                            {category.chat_count && (
                                                <span className="text-xs text-gray-600 dark:text-gray-400">
                                                    ({category.chat_count})
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex gap-1">
                                            <button
                                                type="button"
                                                onClick={() => startEdit(category)}
                                                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                                                aria-label={`Edit category ${category.name}`}
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDeleteCategory?.(category.id)}
                                                className="p-1 hover:bg-red-100 dark:hover:bg-red-900 rounded text-red-500"
                                                aria-label={`Delete category ${category.name}`}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                )
                            )
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
