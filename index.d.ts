declare module "@suryanarayansahu10/sharedutil" {
  export const logger: any;
  export const logError: (...args: any[]) => void;
  export const logToConsole: (...args: any[]) => void;
  export const handleError: any;
}

declare module "@suryanarayansahu10/sharedutil/auth" {
  export const authenticateApi: any;
  export const authenticateSocket: any;
  export const verifyJwtToken: any;
  export const verifyRs256Token: any;
  export const checkRole: (...roles: string[]) => any;
  export const checkUserRole: (allowedRoles: string | string[]) => any;
  export const attachGatewayUser: (
    internalKey?: any,
    res?: any,
    next?: any,
  ) => any;
}

declare module "@suryanarayansahu10/sharedutil/http" {
  export interface ServiceClientOptions {
    baseURL: string;
    internalKey?: string;
    timeout?: number;
    retries?: number;
  }
  export const createServiceClient: (options: ServiceClientOptions) => any;
}

declare module "@suryanarayansahu10/sharedutil/upload" {
  export const upload: any;
  export const createUploadMiddleware: any;
  export const generateSignedUrl: any;
}
