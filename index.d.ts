declare module "sharedUtil" {
  export const logger: any;
  export const logError: (...args: any[]) => void;
  export const logToConsole: (...args: any[]) => void;
  export const authenticateApi: any;
  export const authenticateSocket: any;
  export const verifyJwtToken: any;
  export const checkRole: (...roles: string[]) => any;
  export const upload: any;
  export const handleError: any;
  export const createUploadMiddleware: any;
  export const generateSignedUrl: any;
  export const verifyRs256Token: any;
  export const attachGatewayUser: any;
  export const checkUserRole: any;
  export const createServiceClient: any;

  // ==========================================
  // New Redis Cache Exports (redisClient.js)
  // ==========================================
  //   export const redis: any;
  //   export const setCache: (
  //     key: string,
  //     data: any,
  //     ttlSeconds?: number,
  //   ) => Promise<void>;
  //   export const getCache: <T = any>(key: string) => Promise<T | null>;
  //   export const deleteCache: (key: string) => Promise<number>;

  //   // ==========================================
  //   // New Event Bus Exports (eventBus.js)
  //   // ==========================================
  //   export interface PublishEventOptions {
  //     retries?: number;
  //     delayMs?: number;
  //     correlationId?: string;
  //   }

  //   export const publishEvent: (
  //     topic: string,
  //     payload: Record<string, any>,
  //     options?: PublishEventOptions,
  //   ) => Promise<void>;

  //   export const subscribeEvent: (
  //     topic: string,
  //     handler: (data: any, correlationId?: string) => Promise<void>,
  //   ) => any;

  //   // ==========================================
  //   // New Monitoring Exports (monitoring.js)
  //   // ==========================================
  //   export const setupMonitoring: (app: any, serviceName: string) => void;
}
