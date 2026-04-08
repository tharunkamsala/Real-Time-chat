import { NextRequest, NextResponse } from 'next/server';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

const LINK_PREVIEW_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const DRAFT_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const RESEND_LOOKBACK_MS = 1000 * 60 * 60 * 24 * 7; // only retry failed sends from the last week

function getServiceClient() {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
        throw new Error('Supabase environment variables are not configured for maintenance tasks');
    }

    return createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
}

export async function POST(request: NextRequest) {
    try {
        const cronSecret = process.env.CRON_SECRET;
        const providedSecret = request.headers.get('x-cron-secret');

        if (!cronSecret || providedSecret !== cronSecret) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const supabase = getServiceClient();

        const now = Date.now();
        const linkPreviewCutoff = new Date(now - LINK_PREVIEW_TTL_MS).toISOString();
        const draftCutoff = new Date(now - DRAFT_TTL_MS).toISOString();
        const resendCutoff = new Date(now - RESEND_LOOKBACK_MS).toISOString();

        // Delete stale link previews
        const { data: deletedPreviewRows, error: linkPreviewError } = await supabase
            .from('link_previews')
            .delete()
            .lt('created_at', linkPreviewCutoff)
            .select('id');
        const deletedPreviews = deletedPreviewRows?.length ?? 0;

        // Delete stale drafts
        const { data: deletedDraftRows, error: draftsError } = await supabase
            .from('message_drafts')
            .delete()
            .lt('updated_at', draftCutoff)
            .select('id');
        const deletedDrafts = deletedDraftRows?.length ?? 0;

        // Retry recently failed scheduled messages by returning them to pending
        const { data: resentRows, error: resendError } = await supabase
            .from('scheduled_messages')
            .update({ status: 'pending' })
            .eq('status', 'failed')
            .lte('scheduled_for', new Date().toISOString())
            .gte('scheduled_for', resendCutoff)
            .select('id');
        const resentMessages = resentRows?.length ?? 0;

        return NextResponse.json(
            {
                deletedPreviews,
                deletedDrafts,
                resentMessages,
                errors: [linkPreviewError, draftsError, resendError].filter(Boolean).map((err) => err?.message),
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Maintenance cleanup failed:', error);
        return NextResponse.json({ error: 'Maintenance failed' }, { status: 500 });
    }
}
