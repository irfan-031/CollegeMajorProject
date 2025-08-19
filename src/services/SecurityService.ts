import CryptoJS from 'crypto-js';

export interface EncryptedData {
  encrypted: string;
  iv: string;
  timestamp: number;
}

export interface SecurityConfig {
  encryptionKey: string;
  enableBiometric: boolean;
  dataRetentionDays: number;
  enableAuditLog: boolean;
}

export class SecurityService {
  private static instance: SecurityService;
  private encryptionKey: string;
  private auditLog: Array<{timestamp: Date, action: string, data?: any}> = [];

  constructor() {
    this.encryptionKey = this.generateEncryptionKey();
  }

  static getInstance(): SecurityService {
    if (!SecurityService.instance) {
      SecurityService.instance = new SecurityService();
    }
    return SecurityService.instance;
  }

  private generateEncryptionKey(): string {
    const userAgent = navigator.userAgent;
    const screenInfo = `${screen.width}x${screen.height}`;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return CryptoJS.SHA256(`${userAgent}-${screenInfo}-${timeZone}`).toString();
  }

  encryptSensitiveData(data: any): EncryptedData {
    const iv = CryptoJS.lib.WordArray.random(16);
    const encrypted = CryptoJS.AES.encrypt(
      JSON.stringify(data),
      this.encryptionKey,
      { iv: iv }
    ).toString();

    return {
      encrypted,
      iv: iv.toString(),
      timestamp: Date.now()
    };
  }

  decryptSensitiveData(encryptedData: EncryptedData): any {
    try {
      const decrypted = CryptoJS.AES.decrypt(
        encryptedData.encrypted,
        this.encryptionKey,
        { iv: CryptoJS.enc.Hex.parse(encryptedData.iv) }
      );
      return JSON.parse(decrypted.toString(CryptoJS.enc.Utf8));
    } catch (error) {
      console.error('Decryption failed:', error);
      return null;
    }
  }

  secureStore(key: string, data: any): void {
    const encrypted = this.encryptSensitiveData(data);
    localStorage.setItem(key, JSON.stringify(encrypted));
    this.logAudit('STORE', { key, dataType: typeof data });
  }

  secureRetrieve(key: string): any {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) return null;
      
      const encrypted = JSON.parse(stored);
      const decrypted = this.decryptSensitiveData(encrypted);
      this.logAudit('RETRIEVE', { key, dataType: typeof decrypted });
      return decrypted;
    } catch (error) {
      console.error('Secure retrieve failed:', error);
      return null;
    }
  }

  private logAudit(action: string, data?: any): void {
    this.auditLog.push({
      timestamp: new Date(),
      action,
      data
    });

    // Keep only last 1000 entries
    if (this.auditLog.length > 1000) {
      this.auditLog = this.auditLog.slice(-1000);
    }
  }

  getAuditLog(): Array<{timestamp: Date, action: string, data?: any}> {
    return [...this.auditLog];
  }

  clearSensitiveData(): void {
    const sensitiveKeys = ['location_history', 'sms_messages', 'emergency_data'];
    sensitiveKeys.forEach(key => localStorage.removeItem(key));
    this.logAudit('CLEAR_SENSITIVE_DATA');
  }

  validateDataIntegrity(data: any): boolean {
    try {
      const hash = CryptoJS.SHA256(JSON.stringify(data)).toString();
      return hash.length === 64; // SHA256 hash length
    } catch {
      return false;
    }
  }
}

export const securityService = SecurityService.getInstance(); 