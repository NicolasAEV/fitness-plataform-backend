import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientPortalService } from '../client-portal/client-portal.service';
import { ClientsService } from '../clients/clients.service';
import { Client } from '../clients/entities/client.entity';
import { UserRole } from '../auth/entities/user.entity';
import { CHAT_EVENTS, CHAT_CONFIG } from './constants/chat.constants';
import {
  AuthenticatedSocket,
  SendMessagePayload,
  MarkAsReadPayload,
  TypingPayload,
  SocketResponse,
  ChatMessageResponse,
} from './interfaces/chat.interfaces';

@WebSocketGateway({
  cors: {
    origin: CHAT_CONFIG.CORS_ORIGINS,
    credentials: true,
  },
  namespace: CHAT_CONFIG.NAMESPACE,
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server: Server;

  private readonly connectedUsers = new Map<string, string>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly clientPortalService: ClientPortalService,
    private readonly clientsService: ClientsService,
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
  ) {}

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    const token = client.handshake.auth.token;

    if (!token) {
      this.logger.warn(`Connection rejected: No token provided`);
      client.disconnect();
      return;
    }

    try {
      const payload = this.jwtService.verify(token);
      this.initializeClient(client, payload);
      this.connectedUsers.set(client.userId, client.id);
      this.logger.log(`User connected: ${client.userId} (${client.userRole})`);
    } catch (error) {
      this.logger.warn(`JWT verification failed: ${error.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    if (client.userId) {
      this.connectedUsers.delete(client.userId);
      this.logger.log(`User disconnected: ${client.userId}`);
    }
  }

  @SubscribeMessage(CHAT_EVENTS.SEND_MESSAGE)
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: SendMessagePayload,
  ): Promise<SocketResponse<ChatMessageResponse>> {
    try {
      const message = await this.processMessage(client, data);
      client.emit(CHAT_EVENTS.MESSAGE_SENT, message);
      return { success: true, message };
    } catch (error) {
      this.logger.error(`Error sending message: ${error.message}`);
      client.emit(CHAT_EVENTS.ERROR, { message: error.message });
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage(CHAT_EVENTS.MARK_AS_READ)
  async handleMarkAsRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: MarkAsReadPayload,
  ): Promise<SocketResponse> {
    try {
      await this.processMarkAsRead(client, data);
      return { success: true };
    } catch (error) {
      this.logger.error(`Error marking as read: ${error.message}`);
      client.emit(CHAT_EVENTS.ERROR, { message: error.message });
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage(CHAT_EVENTS.TYPING)
  async handleTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: TypingPayload,
  ): Promise<void> {
    await this.processTyping(client, data);
  }

  private initializeClient(client: AuthenticatedSocket, payload: any): void {
    client.userId = payload.sub;
    client.userRole = payload.role;

    if (payload.role === UserRole.CLIENT) {
      client.clientId = payload.sub;
    } else if (payload.role === UserRole.COACH) {
      client.coachId = payload.sub;
    }
  }

  private async processMessage(
    client: AuthenticatedSocket,
    data: SendMessagePayload,
  ): Promise<ChatMessageResponse> {
    if (client.userRole === UserRole.CLIENT) {
      return this.handleClientMessage(client, data);
    }
    return this.handleCoachMessage(client, data);
  }

  private async handleClientMessage(
    client: AuthenticatedSocket,
    data: SendMessagePayload,
  ): Promise<ChatMessageResponse> {
    const message = await this.clientPortalService.sendMessage(
      client.clientId,
      { content: data.content },
    );

    const coachSocketId = this.connectedUsers.get(message.coachId);
    if (coachSocketId) {
      this.server.to(coachSocketId).emit(CHAT_EVENTS.NEW_MESSAGE, message);
    }

    return message;
  }

  private async handleCoachMessage(
    client: AuthenticatedSocket,
    data: SendMessagePayload,
  ): Promise<ChatMessageResponse> {
    const message = await this.clientsService.sendMessageToClient(
      data.clientId,
      client.coachId,
      data.content,
    );

    const clientSocketId = this.connectedUsers.get(data.clientId);
    if (clientSocketId) {
      this.server.to(clientSocketId).emit(CHAT_EVENTS.NEW_MESSAGE, message);
    }

    return message;
  }

  private async processMarkAsRead(
    client: AuthenticatedSocket,
    data: MarkAsReadPayload,
  ): Promise<void> {
    if (client.userRole === UserRole.CLIENT) {
      await this.handleClientMarkAsRead(client);
    } else if (client.userRole === UserRole.COACH) {
      await this.handleCoachMarkAsRead(client, data);
    }
  }

  private async handleClientMarkAsRead(
    client: AuthenticatedSocket,
  ): Promise<void> {
    await this.clientPortalService.markMessagesAsRead(client.clientId);

    const clientEntity = await this.clientRepository.findOne({
      where: { id: client.clientId },
    });

    if (clientEntity?.coachId) {
      const coachSocketId = this.connectedUsers.get(clientEntity.coachId);
      if (coachSocketId) {
        this.server
          .to(coachSocketId)
          .emit(CHAT_EVENTS.MESSAGES_READ, { clientId: client.clientId });
      }
    }
  }

  private async handleCoachMarkAsRead(
    client: AuthenticatedSocket,
    data: MarkAsReadPayload,
  ): Promise<void> {
    await this.clientsService.markClientMessagesAsRead(
      data.clientId,
      client.coachId,
    );

    const clientSocketId = this.connectedUsers.get(data.clientId);
    if (clientSocketId) {
      this.server
        .to(clientSocketId)
        .emit(CHAT_EVENTS.MESSAGES_READ, { coachId: client.coachId });
    }
  }

  private async processTyping(
    client: AuthenticatedSocket,
    data: TypingPayload,
  ): Promise<void> {
    if (client.userRole === UserRole.CLIENT) {
      await this.handleClientTyping(client, data);
    } else if (client.userRole === UserRole.COACH && data.clientId) {
      this.handleCoachTyping(client, data);
    }
  }

  private async handleClientTyping(
    client: AuthenticatedSocket,
    data: TypingPayload,
  ): Promise<void> {
    const clientEntity = await this.clientRepository.findOne({
      where: { id: client.clientId },
    });

    if (clientEntity?.coachId) {
      const coachSocketId = this.connectedUsers.get(clientEntity.coachId);
      if (coachSocketId) {
        this.server.to(coachSocketId).emit(CHAT_EVENTS.TYPING, {
          clientId: client.clientId,
          isTyping: data.isTyping,
        });
      }
    }
  }

  private handleCoachTyping(
    client: AuthenticatedSocket,
    data: TypingPayload,
  ): void {
    const clientSocketId = this.connectedUsers.get(data.clientId);
    if (clientSocketId) {
      this.server.to(clientSocketId).emit(CHAT_EVENTS.TYPING, {
        coachId: client.coachId,
        isTyping: data.isTyping,
      });
    }
  }
}
