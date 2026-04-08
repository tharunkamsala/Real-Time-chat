import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

const DEFAULT_PAGE_SIZE = 30;
const MAX_PAGE_SIZE = 100;

type SearchBody = {
    query?: string;
    chatId?: string;
    messageType?: string;
    startDate?: string;
    endDate?: string;
    senderId?: string;
    page?: unknown;
    pageSize?: unknown;
};

function parseSearchBody(body: SearchBody) {
    if (!body || typeof body.query !== 'string' || !body.query.trim()) {
        return { success: false as const, error: 'Query is required' };
    }

    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    const dateIsValid = (value?: string) => (value ? !Number.isNaN(Date.parse(value)) : true);

    if (body.chatId && !uuidPattern.test(body.chatId)) {
        return { success: false as const, error: 'Invalid chatId' };
    }

    if (body.senderId && !uuidPattern.test(body.senderId)) {
        return { success: false as const, error: 'Invalid senderId' };
    }

    if (!dateIsValid(body.startDate) || !dateIsValid(body.endDate)) {
        return { success: false as const, error: 'Invalid date range' };
    }

    const page = typeof body.page === 'number' ? body.page : Number(body.page ?? 1);
    const pageSize = typeof body.pageSize === 'number' ? body.pageSize : Number(body.pageSize ?? DEFAULT_PAGE_SIZE);

    if (!Number.isFinite(page) || page < 1) {
        return { success: false as const, error: 'Invalid page' };
    }

    if (!Number.isFinite(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
        return { success: false as const, error: 'Invalid pageSize' };
    }

    return {
        success: true as const,
        data: {
            query: body.query.trim(),
            chatId: body.chatId,
            messageType: body.messageType,
            startDate: body.startDate,
            endDate: body.endDate,
            senderId: body.senderId,
            page,
            pageSize,
        },
    };
}

export async function POST(request: NextRequest) {
    try {
        const supabase = createClient();

        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const json = (await request.json().catch(() => ({}))) as SearchBody;
        const parsed = parseSearchBody(json);

        if (!parsed.success) {
            return NextResponse.json({ error: parsed.error }, { status: 400 });
        }

        const {
            query,
            chatId,
            messageType,
            startDate,
            endDate,
            senderId,
            page = 1,
            pageSize = DEFAULT_PAGE_SIZE,
        } = parsed.data;

        const safePageSize = Math.min(Math.max(pageSize || DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
        const safePage = Math.max(page || 1, 1);
        const rangeStart = (safePage - 1) * safePageSize;
        const rangeEnd = rangeStart + safePageSize - 1;

        // Fetch chat memberships once to avoid subqueries
        const { data: memberships, error: memberError } = await supabase
            .from('chat_members')
            .select('chat_id')
            .eq('user_id', user.id);

        if (memberError) throw memberError;

        const chatIds = (memberships || []).map((m) => m.chat_id);

        if (chatIds.length === 0) {
            return NextResponse.json({ results: [], total: 0, page: safePage, pageSize: safePageSize });
        }

        // If a specific chat is requested, enforce membership
        if (chatId && !chatIds.includes(chatId)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        let dbQuery = supabase
            .from('messages')
            .select(
                `
        id, content, type, created_at, chat_id, sender_id,
        sender:profiles(id, full_name, avatar_url),
        chat:chats(id, name, type)
      `,
                { count: 'exact' }
            )
            .ilike('content', `%${query}%`)
            .order('created_at', { ascending: false })
            .range(rangeStart, rangeEnd);

        dbQuery = dbQuery.in('chat_id', chatId ? [chatId] : chatIds);

        if (messageType) {
            dbQuery = dbQuery.eq('type', messageType);
        }

        if (senderId) {
            dbQuery = dbQuery.eq('sender_id', senderId);
        }

        if (startDate) {
            dbQuery = dbQuery.gte('created_at', new Date(startDate).toISOString());
        }
        if (endDate) {
            dbQuery = dbQuery.lte('created_at', new Date(endDate).toISOString());
        }

        const { data, error, count } = await dbQuery;

        if (error) {
            throw error;
        }

        const total = count ?? 0;
        const results = data || [];
        const hasMore = rangeEnd + 1 < total;

        return NextResponse.json({ results, total, page: safePage, pageSize: safePageSize, hasMore });
    } catch (error) {
        console.error('Search error:', error);
        return NextResponse.json({ error: 'Search failed' }, { status: 500 });
    }
}
