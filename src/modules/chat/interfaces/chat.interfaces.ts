import { Socket } from 'socket.io';

export interface AuthenticatedSocket extends Socket {
  userId: string;
  userRole: string;
  clientId?: string;
  coachId?: string;
}

export interface SendMessagePayload {
  content: string;
  clientId?: string;
}

export interface MarkAsReadPayload {
  clientId?: string;
}

export interface TypingPayload {
  clientId?: string;
  isTyping: boolean;
}

export interface ChatMessageResponse {
  id: string;
  sender: 'client' | 'coach';
  content: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  clientId?: string;
  coachId?: string;
}

export interface MessagesReadEvent {
  clientId?: string;
  coachId?: string;
}

export interface TypingEvent {
  clientId?: string;
  coachId?: string;
  isTyping: boolean;
}

export interface SocketResponse<T = unknown> {
  success: boolean;
  message?: T;
  error?: string;
}
