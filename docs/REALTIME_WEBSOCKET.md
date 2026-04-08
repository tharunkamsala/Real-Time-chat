# WhisperWeb WebSocket & Real-Time Communication

Complete documentation for real-time features including Supabase Realtime, WebSocket channels, and LiveKit WebRTC integration.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Supabase Realtime](#supabase-realtime)
3. [Channel Subscriptions](#channel-subscriptions)
4. [WebRTC Calling System](#webrtc-calling-system)
5. [Event Types & Payloads](#event-types--payloads)
6. [Implementation Guide](#implementation-guide)
7. [Error Handling](#error-handling)

---

## Architecture Overview

### Real-Time Technology Stack

```
┌─────────────────────────────────────────────────────────────┐
│                    REAL-TIME LAYER                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌───────────────────────┐    ┌───────────────────────┐    │
│  │   Supabase Realtime   │    │   LiveKit WebRTC      │    │
│  │   (Phoenix Channels)  │    │   (SFU Media Server)  │    │
│  ├───────────────────────┤    ├───────────────────────┤    │
│  │ • Messages            │    │ • Video Streams       │    │
│  │ • Typing Indicators   │    │ • Audio Streams       │    │
│  │ • Read Receipts       │    │ • Screen Sharing      │    │
│  │ • Presence/Online     │    │ • Data Channels       │    │
│  │ • Reactions           │    │                       │    │
│  │ • Call Status         │    │                       │    │
│  └───────────────────────┘    └───────────────────────┘    │
│           │                            │                    │
│           ▼                            ▼                    │
│  ┌───────────────────────────────────────────────────────┐ │
│  │              WebSocket Connections                     │ │
│  │  wss://xxx.supabase.co/realtime  │  wss://livekit.io  │ │
│  └───────────────────────────────────────────────────────┘ │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Communication Protocols

| Feature | Protocol | Technology |
|---------|----------|------------|
| Messages | WebSocket | Supabase Realtime |
| Typing | WebSocket | Supabase Realtime |
| Presence | WebSocket | Supabase Realtime |
| Read Receipts | WebSocket | Supabase Realtime |
| Reactions | WebSocket | Supabase Realtime |
| Video Calls | WebRTC | LiveKit SFU |
| Voice Calls | WebRTC | LiveKit SFU |
| Screen Share | WebRTC | LiveKit SFU |

---

## Supabase Realtime

### How It Works

Supabase Realtime uses PostgreSQL's `NOTIFY/LISTEN` mechanism wrapped in Phoenix Channels:

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Database   │────▶│  Realtime   │────▶│   Client    │
│  INSERT/    │     │  Server     │     │  WebSocket  │
│  UPDATE/    │     │  (Phoenix)  │     │  Listener   │
│  DELETE     │     │             │     │             │
└─────────────┘     └─────────────┘     └─────────────┘
      │                    │                   │
      │ pg_notify()        │ broadcast         │ onMessage()
      ▼                    ▼                   ▼
```

### Enabled Tables

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reactions;
ALTER PUBLICATION supabase_realtime ADD TABLE message_reads;
ALTER PUBLICATION supabase_realtime ADD TABLE typing_indicators;
ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE calls;
ALTER PUBLICATION supabase_realtime ADD TABLE call_participants;
```

---

## Channel Subscriptions

### Message Channel

Subscribe to messages in a specific chat.

```typescript
// File: src/stores/chatStore.ts

subscribeToChat: (chatId: string) => {
  const supabase = createClient();
  
  // Subscribe to new messages
  const messagesChannel = supabase
    .channel(`messages:${chatId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'messages',
      filter: `chat_id=eq.${chatId}`
    }, (payload) => {
      const { eventType } = payload;
      
      if (eventType === 'INSERT') {
        // Fetch complete message with sender info
        fetchMessageWithSender(payload.new.id);
      } else if (eventType === 'UPDATE') {
        // Update existing message in state
        updateMessageInState(payload.new);
      } else if (eventType === 'DELETE') {
        // Remove message from state
        removeMessageFromState(payload.old.id);
      }
    })
    .subscribe();
    
  set({ messagesChannel });
}
```

### Typing Indicator Channel

Track who is typing in a chat.

```typescript
const typingChannel = supabase
  .channel(`typing:${chatId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'typing_indicators',
    filter: `chat_id=eq.${chatId}`
  }, async (payload) => {
    if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
      // Fetch user profile for typing indicator
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, full_name, avatar_url')
        .eq('id', payload.new.user_id)
        .single();
        
      if (profile) {
        addTypingUser({ ...payload.new, profile });
      }
    } else if (payload.eventType === 'DELETE') {
      removeTypingUser(payload.old.user_id);
    }
  })
  .subscribe();
```

### Reactions Channel

Listen for message reactions.

```typescript
const reactionsChannel = supabase
  .channel(`reactions:${chatId}`)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'message_reactions',
    filter: `message_id=in.(${messageIds.join(',')})`
  }, (payload) => {
    if (payload.eventType === 'INSERT') {
      addReactionToMessage(payload.new);
    } else if (payload.eventType === 'DELETE') {
      removeReactionFromMessage(payload.old);
    }
  })
  .subscribe();
```

### Read Receipts Channel

Track message read status.

```typescript
const readsChannel = supabase
  .channel(`reads:${chatId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'message_reads'
  }, (payload) => {
    updateMessageReadStatus(payload.new.message_id, payload.new.user_id);
  })
  .subscribe();
```

### Call Status Channel

Monitor call state changes.

```typescript
// File: src/stores/callStore.ts

subscribeToCall: (callId: string) => {
  const supabase = createClient();
  
  const callChannel = supabase
    .channel(`call:${callId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'calls',
      filter: `id=eq.${callId}`
    }, (payload) => {
      if (payload.new.status === 'ended') {
        // Call ended, clean up
        cleanup();
      } else if (payload.new.status === 'declined') {
        // Call declined
        setCallDeclined();
      } else if (payload.new.status === 'ongoing') {
        // Call accepted
        setCallOngoing();
      }
    })
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'call_participants',
      filter: `call_id=eq.${callId}`
    }, (payload) => {
      if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
        updateParticipant(payload.new);
      }
    })
    .subscribe();
}
```

### Chat List Channel

Monitor chat updates across all user's chats.

```typescript
subscribeToChats: (userId: string) => {
  const supabase = createClient();
  
  const chatsChannel = supabase
    .channel(`user-chats:${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'messages'
    }, () => {
      // Refetch chats to update last message
      fetchChats(userId);
    })
    .subscribe();
}
```

---

## WebRTC Calling System

### LiveKit Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    LiveKit SFU                               │
│  (Selective Forwarding Unit - Media Server)                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│     ┌──────────┐        ┌──────────┐        ┌──────────┐   │
│     │ Room     │        │ Room     │        │ Room     │   │
│     │ call-001 │        │ call-002 │        │ call-003 │   │
│     └────┬─────┘        └────┬─────┘        └────┬─────┘   │
│          │                   │                   │         │
│   ┌──────┴──────┐     ┌──────┴──────┐     ┌──────┴──────┐ │
│   │ Participant │     │ Participant │     │ Participant │ │
│   │ User A      │     │ User C      │     │ User E      │ │
│   └─────────────┘     └─────────────┘     └─────────────┘ │
│   ┌─────────────┐     ┌─────────────┐     ┌─────────────┐ │
│   │ Participant │     │ Participant │     │ Participant │ │
│   │ User B      │     │ User D      │     │ User F      │ │
│   └─────────────┘     └─────────────┘     │ ...         │ │
│                                           │ (up to 8)   │ │
│                                           └─────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Call Initiation Flow

```
┌─────────┐         ┌─────────┐         ┌─────────┐         ┌─────────┐
│ Caller  │         │ Backend │         │Supabase │         │ Callee  │
└────┬────┘         └────┬────┘         └────┬────┘         └────┬────┘
     │                   │                   │                   │
     │ 1. initiateCall() │                   │                   │
     │──────────────────▶│                   │                   │
     │                   │                   │                   │
     │                   │ 2. INSERT call    │                   │
     │                   │──────────────────▶│                   │
     │                   │                   │                   │
     │                   │                   │ 3. Realtime       │
     │                   │                   │   Broadcast       │
     │                   │                   │──────────────────▶│
     │                   │                   │                   │
     │                   │                   │ 4. Incoming call  │
     │                   │                   │   notification    │
     │                   │                   │◀──────────────────│
     │                   │                   │                   │
     │ 5. GET /api/      │                   │                   │
     │    livekit/token  │                   │                   │
     │──────────────────▶│                   │                   │
     │                   │                   │                   │
     │ 6. JWT Token      │                   │                   │
     │◀──────────────────│                   │                   │
     │                   │                   │                   │
     │ 7. Connect to     │                   │                   │
     │    LiveKit Room   │                   │                   │
     │═══════════════════════════════════════════════════════▶│
     │                   │                   │                   │
```

### Token Generation

```typescript
// File: src/app/api/livekit/token/route.ts

import { AccessToken } from 'livekit-server-sdk';

export async function POST(request: Request) {
  const { roomName, participantName } = await request.json();
  
  const at = new AccessToken(
    process.env.LIVEKIT_API_KEY,
    process.env.LIVEKIT_API_SECRET,
    {
      identity: participantName,
      name: participantName,
    }
  );

  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();
  return Response.json({ token });
}
```

### Room Connection

```typescript
// File: src/components/call/VideoCall.tsx

import { LiveKitRoom, VideoConference } from '@livekit/components-react';

function VideoCall() {
  const { currentCall, livekitToken } = useCallStore();
  
  if (!currentCall || !livekitToken) return null;
  
  return (
    <LiveKitRoom
      serverUrl={process.env.NEXT_PUBLIC_LIVEKIT_URL}
      token={livekitToken}
      room={currentCall.room_name}
      onDisconnected={handleDisconnect}
    >
      <VideoConference />
      <CallControls />
    </LiveKitRoom>
  );
}
```

### Media Tracks

| Track Type | Description |
|------------|-------------|
| `camera` | User's video camera stream |
| `microphone` | User's audio stream |
| `screen_share` | Screen capture stream |
| `screen_share_audio` | Screen audio (when supported) |

### Call Controls Implementation

```typescript
// Toggle microphone
const toggleMute = () => {
  const { localParticipant } = useLocalParticipant();
  if (isMuted) {
    localParticipant.setMicrophoneEnabled(true);
  } else {
    localParticipant.setMicrophoneEnabled(false);
  }
  set({ isMuted: !isMuted });
};

// Toggle camera
const toggleVideo = () => {
  const { localParticipant } = useLocalParticipant();
  if (isVideoEnabled) {
    localParticipant.setCameraEnabled(false);
  } else {
    localParticipant.setCameraEnabled(true);
  }
  set({ isVideoEnabled: !isVideoEnabled });
};

// Toggle screen share
const toggleScreenShare = async () => {
  const { localParticipant } = useLocalParticipant();
  if (isScreenSharing) {
    await localParticipant.setScreenShareEnabled(false);
  } else {
    await localParticipant.setScreenShareEnabled(true);
  }
  set({ isScreenSharing: !isScreenSharing });
};
```

---

## Event Types & Payloads

### Message Events

#### INSERT (New Message)
```typescript
interface MessageInsertPayload {
  eventType: 'INSERT';
  new: {
    id: string;
    chat_id: string;
    sender_id: string;
    content: string;
    type: 'text' | 'image' | 'video' | 'audio' | 'document' | 'gif' | 'voice';
    media_url: string | null;
    created_at: string;
  };
  old: null;
}
```

#### UPDATE (Message Edited/Deleted)
```typescript
interface MessageUpdatePayload {
  eventType: 'UPDATE';
  new: {
    id: string;
    content: string;
    is_edited: boolean;
    is_deleted: boolean;
    updated_at: string;
  };
  old: {
    id: string;
    content: string;
  };
}
```

### Typing Events

#### INSERT (Started Typing)
```typescript
interface TypingInsertPayload {
  eventType: 'INSERT';
  new: {
    id: string;
    chat_id: string;
    user_id: string;
    started_at: string;
  };
  old: null;
}
```

#### DELETE (Stopped Typing)
```typescript
interface TypingDeletePayload {
  eventType: 'DELETE';
  new: null;
  old: {
    id: string;
    chat_id: string;
    user_id: string;
  };
}
```

### Reaction Events

```typescript
interface ReactionPayload {
  eventType: 'INSERT' | 'DELETE';
  new: {
    id: string;
    message_id: string;
    user_id: string;
    emoji: string;
    created_at: string;
  } | null;
  old: {
    id: string;
    message_id: string;
    user_id: string;
    emoji: string;
  } | null;
}
```

### Call Events

```typescript
interface CallPayload {
  eventType: 'INSERT' | 'UPDATE';
  new: {
    id: string;
    chat_id: string;
    initiator_id: string;
    type: 'voice' | 'video';
    status: 'ringing' | 'ongoing' | 'ended' | 'missed' | 'declined';
    room_name: string;
    started_at: string | null;
    ended_at: string | null;
    duration: number | null;
  };
  old: {
    id: string;
    status: string;
  } | null;
}
```

---

## Implementation Guide

### Setting Up Subscriptions

```typescript
// 1. Create Supabase client
import { createClient } from '@/lib/supabase/client';

// 2. Subscribe to channel
const supabase = createClient();

const channel = supabase
  .channel('unique-channel-name')
  .on('postgres_changes', config, callback)
  .subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      console.log('Connected to realtime');
    }
  });

// 3. Clean up on unmount
return () => {
  supabase.removeChannel(channel);
};
```

### Typing Indicator Implementation

```typescript
// Start typing
const startTyping = async (chatId: string, userId: string) => {
  const supabase = createClient();
  
  await supabase.from('typing_indicators').upsert({
    chat_id: chatId,
    user_id: userId,
    started_at: new Date().toISOString()
  }, {
    onConflict: 'chat_id,user_id'
  });
};

// Stop typing (call after 3 seconds of inactivity)
const stopTyping = async (chatId: string, userId: string) => {
  const supabase = createClient();
  
  await supabase
    .from('typing_indicators')
    .delete()
    .eq('chat_id', chatId)
    .eq('user_id', userId);
};

// Usage with debounce
const handleInput = useMemo(() => 
  debounce((value: string) => {
    if (value.length > 0) {
      startTyping(chatId, userId);
    }
  }, 500),
[chatId, userId]);

useEffect(() => {
  // Stop typing after 3 seconds of no input
  const timeoutId = setTimeout(() => {
    stopTyping(chatId, userId);
  }, 3000);
  
  return () => clearTimeout(timeoutId);
}, [input]);
```

### Read Receipt Implementation

```typescript
// Mark message as read
const markAsRead = async (messageId: string, userId: string) => {
  const supabase = createClient();
  
  await supabase.from('message_reads').upsert({
    message_id: messageId,
    user_id: userId,
    read_at: new Date().toISOString()
  }, {
    onConflict: 'message_id,user_id'
  });
};

// Mark visible messages as read using Intersection Observer
const useVisibleMessageRead = (messageId: string, userId: string) => {
  const ref = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          markAsRead(messageId, userId);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    
    if (ref.current) {
      observer.observe(ref.current);
    }
    
    return () => observer.disconnect();
  }, [messageId, userId]);
  
  return ref;
};
```

---

## Error Handling

### Connection Errors

```typescript
const channel = supabase
  .channel('my-channel')
  .on('postgres_changes', config, callback)
  .subscribe((status, error) => {
    if (status === 'CHANNEL_ERROR') {
      console.error('Channel error:', error);
      // Retry connection
      setTimeout(() => {
        channel.subscribe();
      }, 5000);
    } else if (status === 'TIMED_OUT') {
      console.error('Connection timed out');
    } else if (status === 'CLOSED') {
      console.log('Channel closed');
    }
  });
```

### LiveKit Connection Errors

```typescript
<LiveKitRoom
  onError={(error) => {
    console.error('LiveKit error:', error);
    toast.error('Call connection failed');
    cleanup();
  }}
  onDisconnected={(reason) => {
    if (reason === DisconnectReason.PARTICIPANT_REMOVED) {
      toast.info('You were removed from the call');
    } else if (reason === DisconnectReason.ROOM_DELETED) {
      toast.info('Call ended');
    }
    cleanup();
  }}
/>
```

### Reconnection Strategy

```typescript
const reconnectWithBackoff = async (channel, attempt = 0) => {
  const maxAttempts = 5;
  const baseDelay = 1000;
  
  if (attempt >= maxAttempts) {
    console.error('Max reconnection attempts reached');
    return;
  }
  
  const delay = baseDelay * Math.pow(2, attempt);
  await new Promise(resolve => setTimeout(resolve, delay));
  
  try {
    await channel.subscribe();
  } catch (error) {
    reconnectWithBackoff(channel, attempt + 1);
  }
};
```

---

## Performance Optimization

### Channel Cleanup

```typescript
// Always clean up channels when unmounting
useEffect(() => {
  const channel = subscribeToChat(chatId);
  
  return () => {
    unsubscribeFromChat();
  };
}, [chatId]);
```

### Batch Updates

```typescript
// Instead of updating state for each event, batch updates
const pendingUpdates = useRef<Message[]>([]);

const processUpdates = useMemo(() => 
  debounce(() => {
    if (pendingUpdates.current.length > 0) {
      set(state => ({
        messages: [...state.messages, ...pendingUpdates.current]
      }));
      pendingUpdates.current = [];
    }
  }, 100),
[]);

// In subscription callback
(payload) => {
  pendingUpdates.current.push(payload.new);
  processUpdates();
}
```

---

*Last Updated: January 29, 2026*
