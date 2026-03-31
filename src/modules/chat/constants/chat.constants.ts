export const CHAT_EVENTS = {
  // Client -> Server
  SEND_MESSAGE: 'sendMessage',
  MARK_AS_READ: 'markAsRead',
  TYPING: 'typing',

  // Server -> Client
  NEW_MESSAGE: 'newMessage',
  MESSAGE_SENT: 'messageSent',
  MESSAGES_READ: 'messagesRead',
  ERROR: 'error',
} as const;

export const CHAT_CONFIG = {
  NAMESPACE: '/chat',
  CORS_ORIGINS: ['http://localhost:5173', 'http://localhost:5174'],
} as const;

export const AI_CONFIG = {
  MODEL: 'gemini-2.5-flash',
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_MIME_TYPES: [
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
  ],
} as const;
