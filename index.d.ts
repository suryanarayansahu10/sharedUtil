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
}
