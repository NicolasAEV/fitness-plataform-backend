import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    this.initializeTransporter();
  }

  private initializeTransporter(): void {
    const host = this.configService.get<string>('SMTP_HOST');
    const port = this.configService.get<number>('SMTP_PORT', 587);
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');

    if (!host || !user || !pass) {
      this.logger.warn(
        'SMTP configuration incomplete. Email service will be disabled.',
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    this.logger.log('Email transporter initialized successfully');
  }

  async sendClientCredentials(
    email: string,
    tempPassword: string,
    coachName: string,
    clientName: string,
  ): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(
        `Email service disabled. Would send credentials to: ${email}`,
      );
      this.logger.debug(`Temporary password for ${email}: ${tempPassword}`);
      return false;
    }

    const from = this.configService.get<string>(
      'EMAIL_FROM',
      'noreply@fitnesscoach.com',
    );
    const clientPortalUrl = this.configService.get<string>(
      'CLIENT_PORTAL_URL',
      'http://localhost:5174',
    );

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bienvenido a tu plataforma de entrenamiento</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background-color: #0a0a0a;
      color: #ffffff;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #111111;
      border-radius: 16px;
      padding: 40px;
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
    }
    .logo {
      font-size: 28px;
      font-weight: bold;
      color: #c4ff00;
    }
    h1 {
      color: #ffffff;
      font-size: 24px;
      margin-bottom: 20px;
    }
    .highlight {
      color: #c4ff00;
    }
    .credentials-box {
      background-color: #1a1a1a;
      border-radius: 12px;
      padding: 24px;
      margin: 24px 0;
    }
    .credential-item {
      margin: 12px 0;
    }
    .credential-label {
      color: #a1a1aa;
      font-size: 14px;
      margin-bottom: 4px;
    }
    .credential-value {
      color: #ffffff;
      font-size: 18px;
      font-weight: 600;
      background-color: #222222;
      padding: 12px 16px;
      border-radius: 8px;
      font-family: monospace;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #c4ff00 0%, #a8e000 100%);
      color: #0a0a0a;
      text-decoration: none;
      padding: 16px 32px;
      border-radius: 12px;
      font-weight: bold;
      font-size: 16px;
      margin: 20px 0;
    }
    .warning {
      background-color: #422006;
      border: 1px solid #f59e0b;
      border-radius: 8px;
      padding: 16px;
      margin: 20px 0;
      color: #fbbf24;
      font-size: 14px;
    }
    .footer {
      text-align: center;
      color: #71717a;
      font-size: 12px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #222222;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">Fitness Coach</div>
    </div>

    <h1>Hola <span class="highlight">${clientName}</span>,</h1>

    <p>Tu coach <strong>${coachName}</strong> te ha dado acceso a tu plataforma personal de entrenamiento.</p>

    <div class="credentials-box">
      <div class="credential-item">
        <div class="credential-label">Email</div>
        <div class="credential-value">${email}</div>
      </div>
      <div class="credential-item">
        <div class="credential-label">Contrasena temporal</div>
        <div class="credential-value">${tempPassword}</div>
      </div>
    </div>

    <div class="warning">
      <strong>Importante:</strong> Esta es una contrasena temporal. Deberas cambiarla en tu primer inicio de sesion.
    </div>

    <div style="text-align: center;">
      <a href="${clientPortalUrl}/login" class="btn">Iniciar Sesion</a>
    </div>

    <p>Desde tu portal podras:</p>
    <ul>
      <li>Ver tu rutina de entrenamiento</li>
      <li>Consultar tu plan nutricional</li>
      <li>Registrar tu progreso</li>
      <li>Comunicarte con tu coach</li>
    </ul>

    <div class="footer">
      <p>Este email fue enviado automaticamente. Por favor no respondas a este mensaje.</p>
      <p>&copy; ${new Date().getFullYear()} Fitness Coach Platform</p>
    </div>
  </div>
</body>
</html>
    `;

    try {
      await this.transporter.sendMail({
        from,
        to: email,
        subject: `${coachName} te ha dado acceso a tu plataforma de entrenamiento`,
        html: htmlContent,
      });

      this.logger.log(`Credentials email sent successfully to: ${email}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send credentials email to ${email}`, error);
      return false;
    }
  }

  async sendPasswordResetEmail(
    email: string,
    resetToken: string,
    clientName: string,
  ): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(
        `Email service disabled. Would send password reset to: ${email}`,
      );
      return false;
    }

    const from = this.configService.get<string>(
      'EMAIL_FROM',
      'noreply@fitnesscoach.com',
    );
    const clientPortalUrl = this.configService.get<string>(
      'CLIENT_PORTAL_URL',
      'http://localhost:5174',
    );

    const resetUrl = `${clientPortalUrl}/reset-password?token=${resetToken}`;

    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {
      font-family: 'Segoe UI', sans-serif;
      background-color: #0a0a0a;
      color: #ffffff;
      padding: 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #111111;
      border-radius: 16px;
      padding: 40px;
    }
    .btn {
      display: inline-block;
      background: linear-gradient(135deg, #c4ff00 0%, #a8e000 100%);
      color: #0a0a0a;
      text-decoration: none;
      padding: 16px 32px;
      border-radius: 12px;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>Restablecer Contrasena</h1>
    <p>Hola ${clientName},</p>
    <p>Recibimos una solicitud para restablecer tu contrasena. Haz clic en el siguiente boton:</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetUrl}" class="btn">Restablecer Contrasena</a>
    </div>
    <p>Si no solicitaste este cambio, ignora este email.</p>
    <p>El enlace expirara en 1 hora.</p>
  </div>
</body>
</html>
    `;

    try {
      await this.transporter.sendMail({
        from,
        to: email,
        subject: 'Restablecer tu contrasena - Fitness Coach',
        html: htmlContent,
      });

      this.logger.log(`Password reset email sent to: ${email}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send password reset email to ${email}`, error);
      return false;
    }
  }
}
