import nodemailer from 'nodemailer';
import { Twilio } from 'twilio';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import axios from 'axios';
import { 
  Alert, 
  AlertConfiguration, 
  NotificationMethod, 
  EmailNotification, 
  SMSNotification, 
  FCMNotification,
  WebhookNotification,
  NotificationHistory,
  NotificationStatus
} from '../types/alert.types';
import { logger } from '../utils/logger';
import { config } from '../config/env';

export class NotificationService {
  private emailTransporter: nodemailer.Transporter | null = null;
  private twilioClient: Twilio | null = null;
  private firebaseApp: any = null;

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    // Initialize Email service
    if (config.email?.user && config.email?.password) {
      this.emailTransporter = nodemailer.createTransporter({
        host: config.email.host,
        port: config.email.port,
        secure: config.email.secure,
        auth: {
          user: config.email.user,
          pass: config.email.password
        }
      });
    }

    // Initialize Twilio SMS service
    if (config.twilio?.accountSid && config.twilio?.authToken) {
      this.twilioClient = new Twilio(
        config.twilio.accountSid, 
        config.twilio.authToken
      );
    }

    // Initialize Firebase Admin SDK
    if (config.firebase?.serviceAccountPath || config.firebase?.serviceAccount) {
      try {
        const existingApps = getApps();
        
        if (existingApps.length === 0) {
          const credentials = config.firebase.serviceAccountPath
            ? cert(config.firebase.serviceAccountPath)
            : cert(config.firebase.serviceAccount);

          this.firebaseApp = initializeApp({
            credential: credentials,
            projectId: config.firebase.projectId
          });
        } else {
          this.firebaseApp = existingApps[0];
        }
      } catch (error) {
        logger.error('Failed to initialize Firebase Admin SDK:', error);
      }
    }
  }

  /**
   * Send notifications for an alert based on configuration
   */
  async sendAlertNotifications(alert: Alert, configuration: AlertConfiguration): Promise<void> {
    const notificationPromises: Promise<void>[] = [];

    for (const method of configuration.notificationMethods) {
      for (const recipient of configuration.recipients) {
        switch (method) {
          case 'email':
            notificationPromises.push(this.sendEmailNotification(alert, recipient));
            break;
          case 'sms':
            notificationPromises.push(this.sendSMSNotification(alert, recipient));
            break;
          case 'push':
            notificationPromises.push(this.sendPushNotification(alert, recipient));
            break;
          case 'webhook':
            notificationPromises.push(this.sendWebhookNotification(alert, recipient));
            break;
          default:
            logger.warn(`Unsupported notification method: ${method}`);
        }
      }
    }

    await Promise.allSettled(notificationPromises);
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(alert: Alert, recipient: string): Promise<void> {
    try {
      if (!this.emailTransporter) {
        throw new Error('Email service not configured');
      }

      const emailContent = this.generateEmailContent(alert);
      
      const mailOptions: nodemailer.SendMailOptions = {
        from: config.email?.from || 'alerts@rivermonitoring.com',
        to: recipient,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text
      };

      await this.emailTransporter.sendMail(mailOptions);
      
      await this.recordNotificationHistory(alert.id, 'email', recipient, 'sent');
      logger.info(`Email notification sent for alert ${alert.id} to ${recipient}`);
      
    } catch (error) {
      logger.error(`Failed to send email notification for alert ${alert.id}:`, error);
      await this.recordNotificationHistory(
        alert.id, 
        'email', 
        recipient, 
        'failed', 
        error instanceof Error ? error.message : 'Unknown error'
      );
      throw error;
    }
  }

  /**
   * Send SMS notification
   */
  private async sendSMSNotification(alert: Alert, phoneNumber: string): Promise<void> {
    try {
      if (!this.twilioClient) {
        throw new Error('SMS service not configured');
      }

      const smsContent = this.generateSMSContent(alert);
      
      await this.twilioClient.messages.create({
        body: smsContent,
        from: config.twilio?.phoneNumber,
        to: phoneNumber
      });

      await this.recordNotificationHistory(alert.id, 'sms', phoneNumber, 'sent');
      logger.info(`SMS notification sent for alert ${alert.id} to ${phoneNumber}`);
      
    } catch (error) {
      logger.error(`Failed to send SMS notification for alert ${alert.id}:`, error);
      await this.recordNotificationHistory(
        alert.id, 
        'sms', 
        phoneNumber, 
        'failed', 
        error instanceof Error ? error.message : 'Unknown error'
      );
      throw error;
    }
  }

  /**
   * Send push notification
   */
  private async sendPushNotification(alert: Alert, recipient: string): Promise<void> {
    try {
      if (!this.firebaseApp) {
        throw new Error('Firebase service not configured');
      }

      const messaging = getMessaging(this.firebaseApp);
      const pushContent = this.generatePushContent(alert);

      let message: any = {
        notification: {
          title: pushContent.title,
          body: pushContent.body
        },
        data: pushContent.data || {}
      };

      // Determine if recipient is a token, topic, or condition
      if (recipient.startsWith('/topics/')) {
        message.topic = recipient.replace('/topics/', '');
      } else if (recipient.includes('&&') || recipient.includes('||')) {
        message.condition = recipient;
      } else {
        message.token = recipient;
      }

      await messaging.send(message);
      
      await this.recordNotificationHistory(alert.id, 'push', recipient, 'sent');
      logger.info(`Push notification sent for alert ${alert.id} to ${recipient}`);
      
    } catch (error) {
      logger.error(`Failed to send push notification for alert ${alert.id}:`, error);
      await this.recordNotificationHistory(
        alert.id, 
        'push', 
        recipient, 
        'failed', 
        error instanceof Error ? error.message : 'Unknown error'
      );
      throw error;
    }
  }

  /**
   * Send webhook notification
   */
  private async sendWebhookNotification(alert: Alert, webhookUrl: string): Promise<void> {
    try {
      const payload = this.generateWebhookPayload(alert);
      
      const response = await axios.post(webhookUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'RiverMonitoring-Alert-System'
        },
        timeout: 10000 // 10 seconds
      });

      if (response.status >= 200 && response.status < 300) {
        await this.recordNotificationHistory(alert.id, 'webhook', webhookUrl, 'sent');
        logger.info(`Webhook notification sent for alert ${alert.id} to ${webhookUrl}`);
      } else {
        throw new Error(`Webhook returned status ${response.status}`);
      }
      
    } catch (error) {
      logger.error(`Failed to send webhook notification for alert ${alert.id}:`, error);
      await this.recordNotificationHistory(
        alert.id, 
        'webhook', 
        webhookUrl, 
        'failed', 
        error instanceof Error ? error.message : 'Unknown error'
      );
      throw error;
    }
  }

  /**
   * Generate email content
   */
  private generateEmailContent(alert: Alert): { subject: string; html: string; text: string } {
    const subject = `[${alert.severity.toUpperCase()}] ${alert.title}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .header { background-color: ${this.getSeverityColor(alert.severity)}; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; }
          .alert-info { background-color: #f9f9f9; padding: 15px; border-left: 4px solid ${this.getSeverityColor(alert.severity)}; margin: 20px 0; }
          .footer { background-color: #f1f1f1; padding: 10px; text-align: center; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${alert.title}</h1>
          <p>Severity: ${alert.severity.toUpperCase()}</p>
        </div>
        <div class="content">
          <div class="alert-info">
            <p><strong>Message:</strong> ${alert.message}</p>
            <p><strong>Site ID:</strong> ${alert.siteId}</p>
            ${alert.deviceId ? `<p><strong>Device ID:</strong> ${alert.deviceId}</p>` : ''}
            ${alert.triggeredValue !== undefined ? `<p><strong>Current Value:</strong> ${alert.triggeredValue}</p>` : ''}
            ${alert.thresholdValue !== undefined ? `<p><strong>Threshold:</strong> ${alert.thresholdValue}</p>` : ''}
            <p><strong>Time:</strong> ${alert.createdAt.toLocaleString()}</p>
          </div>
          <p>Please take appropriate action based on the severity of this alert.</p>
        </div>
        <div class="footer">
          <p>River Water Level Monitoring System</p>
        </div>
      </body>
      </html>
    `;

    const text = `
${alert.title}
Severity: ${alert.severity.toUpperCase()}

${alert.message}

Details:
- Site ID: ${alert.siteId}
${alert.deviceId ? `- Device ID: ${alert.deviceId}` : ''}
${alert.triggeredValue !== undefined ? `- Current Value: ${alert.triggeredValue}` : ''}
${alert.thresholdValue !== undefined ? `- Threshold: ${alert.thresholdValue}` : ''}
- Time: ${alert.createdAt.toLocaleString()}

Please take appropriate action based on the severity of this alert.

River Water Level Monitoring System
    `;

    return { subject, html, text: text.trim() };
  }

  /**
   * Generate SMS content
   */
  private generateSMSContent(alert: Alert): string {
    return `[${alert.severity.toUpperCase()}] ${alert.title}\n\n${alert.message}\n\nSite: ${alert.siteId}\nTime: ${alert.createdAt.toLocaleString()}`;
  }

  /**
   * Generate push notification content
   */
  private generatePushContent(alert: Alert): FCMNotification {
    return {
      title: `[${alert.severity.toUpperCase()}] ${alert.title}`,
      body: alert.message,
      data: {
        alertId: alert.id,
        siteId: alert.siteId,
        deviceId: alert.deviceId || '',
        alertType: alert.alertType,
        severity: alert.severity,
        timestamp: alert.createdAt.toISOString()
      }
    };
  }

  /**
   * Generate webhook payload
   */
  private generateWebhookPayload(alert: Alert): any {
    return {
      event: 'alert.triggered',
      timestamp: new Date().toISOString(),
      alert: {
        id: alert.id,
        siteId: alert.siteId,
        deviceId: alert.deviceId,
        type: alert.alertType,
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
        triggeredValue: alert.triggeredValue,
        thresholdValue: alert.thresholdValue,
        createdAt: alert.createdAt.toISOString()
      }
    };
  }

  /**
   * Get severity color for styling
   */
  private getSeverityColor(severity: string): string {
    const colors = {
      low: '#28a745',
      medium: '#ffc107',
      high: '#fd7e14',
      critical: '#dc3545'
    };
    return colors[severity as keyof typeof colors] || '#6c757d';
  }

  /**
   * Record notification history
   */
  private async recordNotificationHistory(
    alertId: string,
    method: NotificationMethod,
    recipient: string,
    status: NotificationStatus,
    errorMessage?: string
  ): Promise<void> {
    try {
      const { NotificationHistoryModel } = await import('../models/postgresql/NotificationHistory');
      await NotificationHistoryModel.create({
        alertId,
        method,
        recipient,
        status,
        errorMessage
      });
      logger.info(`Recorded notification history: Alert ${alertId}, Method ${method}, Status ${status}`);
    } catch (error) {
      logger.error('Failed to record notification history:', error);
    }
  }

  /**
   * Test notification service configuration
   */
  async testConfiguration(): Promise<{
    email: boolean;
    sms: boolean;
    push: boolean;
  }> {
    return {
      email: !!this.emailTransporter,
      sms: !!this.twilioClient,
      push: !!this.firebaseApp
    };
  }
}