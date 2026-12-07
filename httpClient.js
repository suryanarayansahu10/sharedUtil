import axios from "axios";

export const createServiceClient = ({
  baseURL,
  internalKey,
  timeout = 5000,
  retries = 2,
}) => {
  const client = axios.create({
    baseURL,
    timeout,
    headers: {
      "Content-Type": "application/json",
      ...(internalKey && { "x-internal-key": internalKey }),
    },
  });

  // Auto-retry transient cold-start / socket reset errors
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error.config;
      const retryableCodes = [
        "ECONNREFUSED",
        "ECONNRESET",
        "ETIMEDOUT",
        "EPIPE",
      ];

      config._retryCount = config._retryCount || 0;

      if (retryableCodes.includes(error.code) && config._retryCount < retries) {
        config._retryCount += 1;
        await new Promise((res) => setTimeout(res, 400 * config._retryCount));
        return client(config);
      }

      return Promise.reject(error);
    },
  );

  return client;
};
