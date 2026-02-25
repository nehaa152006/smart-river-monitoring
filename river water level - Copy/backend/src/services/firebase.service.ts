import { initializeApp, getApps, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore, FieldValue } from 'firebase-admin/firestore';
import { getMessaging, Message, BatchResponse } from 'firebase-admin/messaging';
import { logger } from '../utils/logger';
import { config } from '../config/env';

export class FirebaseService {
  private static app: App | null = null;
  private static firestore: Firestore | null = null;
  private static messaging: any = null;

  /**
   * Initialize Firebase Admin SDK
   */
  static initialize(): void {
    try {
      if (getApps().length === 0) {
        let credentials;
        
        if (config.firebase?.serviceAccountPath) {
          credentials = cert(config.firebase.serviceAccountPath);
        } else if (config.firebase?.serviceAccount) {
          credentials = cert(config.firebase.serviceAccount);
        } else {
          logger.warn('Firebase credentials not configured, some features will be disabled');
          return;
        }

        this.app = initializeApp({
          credential: credentials,
          projectId: config.firebase.projectId
        });

        this.firestore = getFirestore(this.app);
        this.messaging = getMessaging(this.app);
        
        logger.info('Firebase Admin SDK initialized successfully');
      } else {
        this.app = getApps()[0];
        this.firestore = getFirestore();
        this.messaging = getMessaging();
      }
    } catch (error) {
      logger.error('Failed to initialize Firebase:', error);
    }
  }

  /**
   * Get Firestore instance
   */
  static getFirestore(): Firestore | null {
    if (!this.firestore) {
      this.initialize();
    }
    return this.firestore;
  }

  /**
   * Get Messaging instance
   */
  static getMessaging(): any {
    if (!this.messaging) {
      this.initialize();
    }
    return this.messaging;
  }

  /**
   * Sync user data to Firestore
   */
  static async syncUser(userId: string, userData: {
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    status: string;
    profileImageUrl?: string;
    preferences?: any;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('users').doc(userId).set({
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        role: userData.role,
        status: userData.status,
        profileImageUrl: userData.profileImageUrl,
        preferences: userData.preferences || {},
        lastUpdated: FieldValue.serverTimestamp()
      }, { merge: true });

      logger.debug(`User ${userId} synced to Firestore`);
    } catch (error) {
      logger.error('Error syncing user to Firestore:', error);
    }
  }

  /**
   * Sync site data to Firestore
   */
  static async syncSite(siteId: string, siteData: {
    name: string;
    description?: string;
    latitude: number;
    longitude: number;
    riverName?: string;
    isActive: boolean;
    thresholds?: any;
    metadata?: any;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('sites').doc(siteId).set({
        name: siteData.name,
        description: siteData.description,
        location: {
          latitude: siteData.latitude,
          longitude: siteData.longitude
        },
        riverName: siteData.riverName,
        isActive: siteData.isActive,
        thresholds: siteData.thresholds || {},
        metadata: siteData.metadata || {},
        lastUpdated: FieldValue.serverTimestamp()
      }, { merge: true });

      logger.debug(`Site ${siteId} synced to Firestore`);
    } catch (error) {
      logger.error('Error syncing site to Firestore:', error);
    }
  }

  /**
   * Sync device data to Firestore
   */
  static async syncDevice(deviceId: string, deviceData: {
    siteId: string;
    deviceName: string;
    deviceType: string;
    serialNumber?: string;
    status: string;
    batteryLevel?: number;
    signalStrength?: number;
    lastDataReceived?: Date;
    metadata?: any;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('devices').doc(deviceId).set({
        siteId: deviceData.siteId,
        deviceName: deviceData.deviceName,
        deviceType: deviceData.deviceType,
        serialNumber: deviceData.serialNumber,
        status: deviceData.status,
        batteryLevel: deviceData.batteryLevel,
        signalStrength: deviceData.signalStrength,
        lastDataReceived: deviceData.lastDataReceived,
        metadata: deviceData.metadata || {},
        lastUpdated: FieldValue.serverTimestamp()
      }, { merge: true });

      logger.debug(`Device ${deviceId} synced to Firestore`);
    } catch (error) {
      logger.error('Error syncing device to Firestore:', error);
    }
  }

  /**
   * Sync real-time sensor data to Firestore
   */
  static async syncRealTimeData(deviceId: string, sensorData: {
    siteId: string;
    timestamp: Date;
    measurements: {
      waterLevel?: number;
      temperature?: number;
      flowRate?: number;
      turbidity?: number;
      ph?: number;
      dissolvedOxygen?: number;
    };
    metadata?: any;
    dataQuality?: {
      score: number;
      flags: string[];
    };
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      // Update real-time data document (latest reading per device)
      await firestore.collection('realTimeData').doc(deviceId).set({
        siteId: sensorData.siteId,
        deviceId,
        timestamp: sensorData.timestamp,
        measurements: sensorData.measurements,
        metadata: sensorData.metadata || {},
        dataQuality: sensorData.dataQuality,
        lastUpdated: FieldValue.serverTimestamp()
      });

      // Also add to historical sensor data with auto-generated ID
      await firestore.collection('sensorData').add({
        siteId: sensorData.siteId,
        deviceId,
        timestamp: sensorData.timestamp,
        measurements: sensorData.measurements,
        metadata: sensorData.metadata || {},
        dataQuality: sensorData.dataQuality,
        createdAt: FieldValue.serverTimestamp()
      });

      logger.debug(`Real-time data for device ${deviceId} synced to Firestore`);
    } catch (error) {
      logger.error('Error syncing real-time data to Firestore:', error);
    }
  }

  /**
   * Sync alert to Firestore
   */
  static async syncAlert(alertId: string, alertData: {
    siteId: string;
    deviceId?: string;
    alertType: string;
    severity: string;
    title: string;
    message: string;
    triggeredValue?: number;
    thresholdValue?: number;
    isAcknowledged: boolean;
    acknowledgedBy?: string;
    acknowledgedAt?: Date;
    resolvedAt?: Date;
    createdAt: Date;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('alerts').doc(alertId).set({
        siteId: alertData.siteId,
        deviceId: alertData.deviceId,
        alertType: alertData.alertType,
        severity: alertData.severity,
        title: alertData.title,
        message: alertData.message,
        triggeredValue: alertData.triggeredValue,
        thresholdValue: alertData.thresholdValue,
        isAcknowledged: alertData.isAcknowledged,
        acknowledgedBy: alertData.acknowledgedBy,
        acknowledgedAt: alertData.acknowledgedAt,
        resolvedAt: alertData.resolvedAt,
        createdAt: alertData.createdAt,
        lastUpdated: FieldValue.serverTimestamp()
      }, { merge: true });

      logger.debug(`Alert ${alertId} synced to Firestore`);
    } catch (error) {
      logger.error('Error syncing alert to Firestore:', error);
    }
  }

  /**
   * Send in-app notification
   */
  static async sendInAppNotification(userId: string, notification: {
    type: string;
    title: string;
    message: string;
    data?: any;
    alertId?: string;
    siteId?: string;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore
        .collection('notifications')
        .doc(userId)
        .collection('messages')
        .add({
          type: notification.type,
          title: notification.title,
          message: notification.message,
          data: notification.data || {},
          alertId: notification.alertId,
          siteId: notification.siteId,
          read: false,
          createdAt: FieldValue.serverTimestamp()
        });

      logger.debug(`In-app notification sent to user ${userId}`);
    } catch (error) {
      logger.error('Error sending in-app notification:', error);
    }
  }

  /**
   * Send push notification
   */
  static async sendPushNotification(tokens: string[], notification: {
    title: string;
    body: string;
    data?: Record<string, string>;
  }): Promise<BatchResponse | null> {
    try {
      const messaging = this.getMessaging();
      if (!messaging) return null;

      const message: Message = {
        notification: {
          title: notification.title,
          body: notification.body
        },
        data: notification.data || {}
      };

      const response = await messaging.sendToDevice(tokens, message);
      logger.debug(`Push notification sent to ${tokens.length} devices`);
      
      return response;
    } catch (error) {
      logger.error('Error sending push notification:', error);
      return null;
    }
  }

  /**
   * Send push notification to topic
   */
  static async sendPushNotificationToTopic(topic: string, notification: {
    title: string;
    body: string;
    data?: Record<string, string>;
  }): Promise<string | null> {
    try {
      const messaging = this.getMessaging();
      if (!messaging) return null;

      const message: Message = {
        topic,
        notification: {
          title: notification.title,
          body: notification.body
        },
        data: notification.data || {}
      };

      const messageId = await messaging.send(message);
      logger.debug(`Push notification sent to topic ${topic}, messageId: ${messageId}`);
      
      return messageId;
    } catch (error) {
      logger.error('Error sending push notification to topic:', error);
      return null;
    }
  }

  /**
   * Subscribe user to topic
   */
  static async subscribeToTopic(tokens: string[], topic: string): Promise<void> {
    try {
      const messaging = this.getMessaging();
      if (!messaging) return;

      await messaging.subscribeToTopic(tokens, topic);
      logger.debug(`${tokens.length} devices subscribed to topic ${topic}`);
    } catch (error) {
      logger.error('Error subscribing to topic:', error);
    }
  }

  /**
   * Unsubscribe user from topic
   */
  static async unsubscribeFromTopic(tokens: string[], topic: string): Promise<void> {
    try {
      const messaging = this.getMessaging();
      if (!messaging) return;

      await messaging.unsubscribeFromTopic(tokens, topic);
      logger.debug(`${tokens.length} devices unsubscribed from topic ${topic}`);
    } catch (error) {
      logger.error('Error unsubscribing from topic:', error);
    }
  }

  /**
   * Update user device token
   */
  static async updateUserDeviceToken(userId: string, token: string, deviceInfo?: {
    platform: string;
    deviceId: string;
    appVersion: string;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('deviceTokens').doc(userId).set({
        tokens: FieldValue.arrayUnion(token),
        deviceInfo: deviceInfo || {},
        lastUpdated: FieldValue.serverTimestamp()
      }, { merge: true });

      logger.debug(`Device token updated for user ${userId}`);
    } catch (error) {
      logger.error('Error updating device token:', error);
    }
  }

  /**
   * Remove user device token
   */
  static async removeUserDeviceToken(userId: string, token: string): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('deviceTokens').doc(userId).update({
        tokens: FieldValue.arrayRemove(token),
        lastUpdated: FieldValue.serverTimestamp()
      });

      logger.debug(`Device token removed for user ${userId}`);
    } catch (error) {
      logger.error('Error removing device token:', error);
    }
  }

  /**
   * Get user device tokens
   */
  static async getUserDeviceTokens(userId: string): Promise<string[]> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return [];

      const doc = await firestore.collection('deviceTokens').doc(userId).get();
      if (doc.exists) {
        const data = doc.data();
        return data?.tokens || [];
      }
      return [];
    } catch (error) {
      logger.error('Error getting device tokens:', error);
      return [];
    }
  }

  /**
   * Log user activity
   */
  static async logActivity(userId: string, activity: {
    action: string;
    resource?: string;
    resourceId?: string;
    details?: any;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('activityLogs').add({
        userId,
        action: activity.action,
        resource: activity.resource,
        resourceId: activity.resourceId,
        details: activity.details || {},
        ipAddress: activity.ipAddress,
        userAgent: activity.userAgent,
        timestamp: FieldValue.serverTimestamp()
      });

      logger.debug(`Activity logged for user ${userId}: ${activity.action}`);
    } catch (error) {
      logger.error('Error logging activity:', error);
    }
  }

  /**
   * Update system status
   */
  static async updateSystemStatus(status: {
    component: string;
    status: 'healthy' | 'degraded' | 'down';
    message?: string;
    metrics?: any;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('systemStatus').doc(status.component).set({
        status: status.status,
        message: status.message,
        metrics: status.metrics || {},
        lastUpdated: FieldValue.serverTimestamp()
      }, { merge: true });

      logger.debug(`System status updated for ${status.component}: ${status.status}`);
    } catch (error) {
      logger.error('Error updating system status:', error);
    }
  }

  /**
   * Sync site permissions
   */
  static async syncSitePermissions(userId: string, siteId: string, permissions: {
    canView: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canManageAlerts: boolean;
  }): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      await firestore.collection('sitePermissions').doc(`${userId}_${siteId}`).set({
        userId,
        siteId,
        ...permissions,
        lastUpdated: FieldValue.serverTimestamp()
      });

      logger.debug(`Site permissions synced for user ${userId}, site ${siteId}`);
    } catch (error) {
      logger.error('Error syncing site permissions:', error);
    }
  }

  /**
   * Clean up old data
   */
  static async cleanupOldData(): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Clean up old activity logs
      const activityLogsQuery = firestore
        .collection('activityLogs')
        .where('timestamp', '<', thirtyDaysAgo)
        .limit(100);

      const activityLogsSnapshot = await activityLogsQuery.get();
      const batch = firestore.batch();
      
      activityLogsSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });

      if (!activityLogsSnapshot.empty) {
        await batch.commit();
        logger.info(`Cleaned up ${activityLogsSnapshot.docs.length} old activity logs`);
      }

      // Clean up old in-app notifications (older than 90 days)
      const ninetyDaysAgo = new Date();
      ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

      // This would need to be implemented with a cloud function due to collection group queries
      logger.debug('Old notification cleanup scheduled for cloud function');

    } catch (error) {
      logger.error('Error cleaning up old data:', error);
    }
  }

  /**
   * Batch write operations
   */
  static async batchWrite(operations: Array<{
    type: 'set' | 'update' | 'delete';
    collection: string;
    document: string;
    data?: any;
  }>): Promise<void> {
    try {
      const firestore = this.getFirestore();
      if (!firestore) return;

      const batch = firestore.batch();
      
      operations.forEach(op => {
        const docRef = firestore.collection(op.collection).doc(op.document);
        
        switch (op.type) {
          case 'set':
            batch.set(docRef, op.data);
            break;
          case 'update':
            batch.update(docRef, op.data);
            break;
          case 'delete':
            batch.delete(docRef);
            break;
        }
      });

      await batch.commit();
      logger.debug(`Batch write completed with ${operations.length} operations`);
    } catch (error) {
      logger.error('Error in batch write:', error);
    }
  }
}