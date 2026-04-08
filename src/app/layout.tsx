import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'WhisperWeb - Secure Messaging',
    description: 'A modern, secure messaging application built with Next.js and Supabase',
    icons: {
        icon: '/favicon.ico',
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={inter.className}>
                <Providers>
                    {children}
                    <Toaster
                        position="top-center"
                        toastOptions={{
                            duration: 4000,
                            style: {
                                background: 'hsl(var(--background))',
                                color: 'hsl(var(--foreground))',
                                border: '1px solid hsl(var(--border))',
                            },
                            success: {
                                iconTheme: {
                                    primary: 'hsl(161 100% 35%)',
                                    secondary: 'white',
                                },
                            },
                            error: {
                                iconTheme: {
                                    primary: 'hsl(0 84.2% 60.2%)',
                                    secondary: 'white',
                                },
                            },
                        }}
                    />
                </Providers>
            </body>
        </html>
    );
}
