# 🔧 WhisperWeb Enhancement Integration Guide

## Overview

WhisperWeb has been significantly enhanced with 16+ new features across messaging, UI/UX, social, security, and productivity domains. This guide helps you integrate and use these features.

## 📋 What Was Added

### Database Changes ✅
- **15 new tables** for features like drafts, polls, statuses, backups, etc.
- **RLS policies** for all tables ensuring data security
- **Triggers & functions** for automatic timestamp updates and message expiry
- **Indexes** for optimized queries

### TypeScript Types ✅
- **20+ new interfaces** for type safety
- Types for: `MessageFormat`, `LinkPreview`, `Poll`, `ScheduledMessage`, `StatusUpdate`, etc.
- Backward compatible with existing types

### Utility Libraries ✅
- `messageFormatting.ts` - Rich text parsing and rendering
- `linkPreview.ts` - Open Graph metadata extraction
- `messageFeatures.ts` - Draft management, polls, notifications, backups
- All utilities are **framework-agnostic** and can be used anywhere

### Custom Hooks ✅
- `useMessageFormatting` - Format text with markdown
- `useLinkPreview` - Auto-fetch link metadata
- `useDraft` - Manage message drafts
- `usePoll` - Create and manage polls
- `useNotifications` - Browser notifications
- `useMessageSearch` - Advanced search
- `useBackup` - Create backups

### React Components ✅
- `LinkPreviewCard` - Display link previews
- `PollComponent` - Interactive poll voting
- `StatusViewer` - Full-screen story viewer
- `ChatCategoriesManager` - Organize chats
- Features showcase page at `/features`

### API Endpoints ✅
- `POST /api/link-preview` - Fetch link metadata
- `POST /api/messages/search` - Search with filters
- `POST /api/backup` - Download backup

### Store Updates ✅
- New `useFeaturesStore` for state management
- Methods for all feature operations
- Proper Supabase integration

## 🚀 Quick Integration Steps

### 1. Run Database Migrations

Copy the new tables from `supabase/schema.sql` and run in your Supabase SQL Editor:

```sql
-- New tables added to schema.sql
-- Run everything from line 250+ for new features
```

### 2. Update Message Component

```typescript
import { LinkPreviewCard } from '@/components/chat/LinkPreview';
import { PollComponent } from '@/components/chat/PollComponent';
import { useLinkPreview } from '@/hooks/useFeatures';

export function Message({ message }) {
  const { previews } = useLinkPreview(message.content);

  return (
    <div className="message">
      {/* Existing message content */}
      
      {/* Link previews */}
      {previews && Object.entries(previews).map(([url, preview]) => (
        <LinkPreviewCard key={url} preview={preview} />
      ))}
      
      {/* Poll if exists */}
      {message.poll && <PollComponent poll={message.poll} />}
    </div>
  );
}
```

### 3. Enhance Message Input

```typescript
import { useDraft } from '@/hooks/useFeatures';
import { useMessageFormatting } from '@/hooks/useFeatures';

export function MessageInput({ chatId }) {
  const { draft, saveDraftContent } = useDraft(chatId);
  const { content, setContent } = useMessageFormatting();

  useEffect(() => {
    if (draft) setContent(draft.content);
  }, [chatId, draft]);

  const handleChange = (e) => {
    setContent(e.target.value);
    saveDraftContent(e.target.value);
  };

  return (
    <textarea
      value={content}
      onChange={handleChange}
      placeholder="Type a message... (Supports **bold**, *italic*, `code`)"
    />
  );
}
```

### 4. Add Features Menu

```typescript
import { ChatCategoriesManager } from '@/components/chat/ChatCategoriesManager';
import { useFeatures Store } from '@/stores/featuresStore';

export function ChatHeader() {
  const { chatCategories, createChatCategory } = useFeaturesStore();

  return (
    <div className="chat-header">
      {/* Existing header */}
      
      <ChatCategoriesManager
        categories={chatCategories}
        onAddCategory={createChatCategory}
      />
    </div>
  );
}
```

### 5. Add Features Page Link

```typescript
// Add to sidebar navigation
<Link href="/features">Features Showcase</Link>
```

## 📚 Usage Examples

### Message Formatting

```typescript
// User types: "This is **bold** text"
const { content, formatSelected } = useMessageFormatting();

// In UI:
<button onClick={() => formatSelected('bold')}>Bold</button>
<button onClick={() => formatSelected('italic')}>Italic</button>
<button onClick={() => formatSelected('code')}>Code</button>
```

### Message Search

```typescript
const { search, results, loading } = useMessageSearch();

const handleSearch = async () => {
  await search({
    query: 'hello',
    messageType: 'text',
    chatId: currentChatId,
    startDate: new Date('2024-01-01'),
    endDate: new Date(),
  });
};
```

### Create Poll

```typescript
const { useFeaturesStore } = require('@/stores/featuresStore');
const store = useFeaturesStore();

await store.createPoll(messageId, 'What\'s your favorite color?', [
  'Red',
  'Blue',
  'Green',
], false);
```

### Schedule Message

```typescript
const { scheduleMessage } = useFeaturesStore();

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);

await scheduleMessage(
  chatId,
  'Good morning!',
  tomorrow,
  'text'
);
```

### Status/Stories

```typescript
const { statusUpdates, createStatusUpdate } = useFeaturesStore();

// Upload a story
await createStatusUpdate(
  'Check this out!', // optional text
  mediaUrl,          // image/video URL
  'image'            // or 'video'
);

// View stories
<StatusViewer
  statuses={statusUpdates}
  currentIndex={0}
  onClose={() => {}}
  onPrev={() => {}}
  onNext={() => {}}
/>
```

### Create Backup

```typescript
const { createBackup, backupLoading } = useBackup();

const handleBackup = async () => {
  await createBackup('full');
  // Download automatically triggered
};
```

## 🔒 Security Setup

### Enable RLS on New Tables

All tables have RLS policies included in `schema.sql`. Verify in Supabase:

```sql
SELECT * FROM information_schema.role_table_grants 
WHERE table_name IN ('message_drafts', 'scheduled_messages', etc.);
```

### Add Domain Whitelist

In `src/app/api/link-preview/route.ts`, update `ALLOWED_DOMAINS`:

```typescript
const ALLOWED_DOMAINS = [
  'youtube.com',
  'github.com',
  'yoursite.com', // Add your domains
];
```

### Secure Backup Endpoint

The backup endpoint only returns user's own data:

```typescript
// Already implemented - only fetches chats user is member of
const { data: chats } = await supabase
  .from('chat_members')
  .select('chat_id')
  .eq('user_id', user.id); // User filtered
```

## 🎯 Testing Features

### Test Message Formatting
1. Go to any chat
2. Type: "This is **bold**, *italic*, and `code`"
3. Should render with proper formatting

### Test Link Preview
1. Send a message with a URL
2. API should fetch Open Graph data
3. Preview card appears below message

### Test Search
1. Go to `/features` page
2. Try search dialog
3. Should return matching messages

### Test Drafts
1. Type a message but don't send
2. Leave the chat
3. Return to same chat
4. Message text should be restored

### Test Notifications
1. Click "Enable Notifications"
2. Click "Send Test"
3. Should see browser notification

### Test Backup
1. Click "Full Backup"
2. JSON file downloads
3. Check contents include messages and chats

## 📊 Performance Tips

### Debounce Link Previews
Links are fetched with 500ms debounce to avoid excessive API calls.

### Cache Drafts Locally
Drafts use localStorage, reducing database queries.

### Index Search
Add database index for faster search:
```sql
CREATE INDEX idx_messages_content_full_text 
ON messages USING gin(to_tsvector('english', content));
```

### Limit Search Results
Searches return max 50 results by default. Implement pagination for large datasets.

## 🐛 Troubleshooting

### Link Previews Not Showing
- Check if domain is in `ALLOWED_DOMAINS`
- Verify URL is valid and accessible
- Check network tab for 403/500 errors

### Search Returns No Results
- Ensure messages exist in database
- Check RLS policies allow viewing messages
- Verify user is chat member

### Drafts Not Saving
- Check localStorage is enabled
- Verify browser allows localStorage
- Check browser console for errors

### Notifications Not Working
- Request permission (browser popup)
- Check "Notification in browser settings
- Verify `Notification.permission === 'granted'`

### Backup Fails
- Check user is authenticated
- Verify user has chat data
- Check API endpoint is working

## 📈 Monitoring & Analytics

### Track Feature Usage

```typescript
// Add telemetry
const trackEvent = (eventName: string, data?: any) => {
  console.log(`Event: ${eventName}`, data);
  // Send to analytics service
};

// In components
trackEvent('message_formatting', { format: 'bold' });
trackEvent('link_preview_fetched', { domain });
trackEvent('poll_created', { optionCount: 4 });
trackEvent('backup_created', { type: 'full' });
```

### Monitor API Performance

Track response times for link preview and search:

```typescript
const startTime = performance.now();
// API call
const duration = performance.now() - startTime;
console.log(`API call took ${duration}ms`);
```

## 🚀 Deployment Checklist

- [ ] Run database migrations
- [ ] Verify all RLS policies are enabled
- [ ] Test all features in staging
- [ ] Update `.env` variables if needed
- [ ] Verify API endpoints are accessible
- [ ] Test notifications on mobile
- [ ] Backup existing database
- [ ] Monitor error logs post-deployment
- [ ] Gather user feedback

## 📞 Support

For issues with specific features:

1. Check `FEATURES.md` for detailed docs
2. Review component usage examples
3. Check browser console for errors
4. Verify database tables exist
5. Ensure RLS policies are correct

---

**Ready to use all the new features in your WhisperWeb instance!** 🎉
