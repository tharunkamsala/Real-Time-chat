import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

type ChatIdRow = { chat_id: string };
type MessageRow = { id: string };

export async function POST(request: NextRequest) {
    try {
        const supabase = createClient();

        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { type = 'full' } = await request.json();

        let backupData: any = {};

        // Fetch all chats
        const { data: chats } = await supabase
            .from('chat_members')
            .select('chat_id')
            .eq('user_id', user.id);

        if (chats && chats.length > 0) {
            const chatIds = (chats as ChatIdRow[]).map((c) => c.chat_id);

            // Fetch messages
            const { data: messages } = await supabase
                .from('messages')
                .select('*')
                .in('chat_id', chatIds)
                .order('created_at', { ascending: false });

            backupData.messages = messages || [];
            backupData.message_count = messages?.length || 0;

            // Fetch chat info
            const { data: chatDetails } = await supabase
                .from('chats')
                .select('*')
                .in('id', chatIds);

            backupData.chats = chatDetails || [];
            backupData.chat_count = chatDetails?.length || 0;

            // Fetch reactions
            const { data: reactions } = await supabase
                .from('message_reactions')
                .select('*')
                .in(
                    'message_id',
                    (messages as MessageRow[] | null)?.map((m) => m.id) || []
                );

            backupData.reactions = reactions || [];

            // Fetch starred messages
            const { data: starred } = await supabase
                .from('starred_messages')
                .select('*')
                .eq('user_id', user.id);

            backupData.starred = starred || [];
        }

        backupData.backup_type = type;
        backupData.backup_date = new Date().toISOString();
        backupData.user_id = user.id;

        // Create JSON file
        const jsonString = JSON.stringify(backupData, null, 2);
        const buffer = Buffer.from(jsonString, 'utf-8');

        return new NextResponse(buffer, {
            headers: {
                'Content-Type': 'application/json',
                'Content-Disposition': `attachment; filename="whisperweb_backup_${new Date().toISOString().split('T')[0]}.json"`,
            },
        });
    } catch (error) {
        console.error('Backup error:', error);
        return NextResponse.json({ error: 'Backup creation failed' }, { status: 500 });
    }
}
