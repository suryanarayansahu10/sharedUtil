import jwt from "jsonwebtoken";
import { logger, logError } from "./logger.js";
import jwksClient from "jwks-rsa";

/**
 * Middleware factory for API
 */
export const authenticateApi = (secretKey) => {
  return async (req, res, next) => {
    console.log("Request received for api auth");

    try {
      const token = req.cookies.accessToken;
      logger.info("API Authentication: Token received", { token });

      if (!token) {
        logger.warn("API Authentication: Access Denied. No token provided.");
        return res
          .status(401)
          .send({ message: "Access Denied. No token provided." });
      }

      const verified = jwt.verify(token, secretKey);
      req.user = { _id: verified._id, role: verified.role }; // Only use what's in the token

      if (!req.user || !req.user) {
        logger.warn("API Authentication: Invalid token, user not found.");
        return res.status(401).send("Invalid token.");
      }

      logger.info("API Authentication: User authenticated", {
        userId: req.user._id,
      });
      next();
    } catch (error) {
      console.log(error);
      logError("API Authentication: Error occurred", { error: error.message });
      res.status(400).send("Invalid token received.");
    }
  };
};

/**
 * Middleware factory for socket auth with user-fetching logic injected
 */
export const authenticateSocket = (findUserById, secretKey) => {
  return async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      logger.info("Socket Authentication: Token received", { token });

      if (!token) {
        logger.warn("Socket Authentication: Access Denied. No token provided.");
        return next(new Error("Access Denied. No token provided."));
      }

      const verified = jwt.verify(token, secretKey);
      socket.user = await findUserById(verified.id);

      if (!socket.user) {
        logger.warn("Socket Authentication: Invalid token, user not found.");
        return next(new Error("Invalid token."));
      }

      logger.info("Socket Authentication: User authenticated", {
        userId: socket.user._id,
      });
      next();
    } catch (error) {
      logError("Socket Authentication: Error occurred", {
        error: error.message,
      });
      next(new Error("Invalid token received."));
    }
  };
};

// Role-based check stays unchanged
export const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    const userRole = req.user.role;
    logger.info("Role Check: User role verification", {
      userId: req.user._id,
      role: userRole,
      allowedRoles,
    });
    if (!allowedRoles.includes(userRole)) {
      logger.warn("Role Check: Unauthorized access attempt", {
        userId: req.user._id,
        role: userRole,
      });
      return res.status(403).send({
        message:
          "Unauthorized access, only Admin has the permission to view this page.",
      });
    }
    logger.info("Role Check: Access granted", {
      userId: req.user._id,
      role: userRole,
    });
    next();
  };
};

//Verify jwttoken in api gateway

export const verifyJwtToken = (req, res, next) => {
  try {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
      logger.warn("Gateway: No token provided.");
      return res.status(401).json({ message: "Access Denied. No token." });
    }

    const verified = jwt.verify(token, process.env.SECRET_KEY);
    req.user = verified.tokendata; // Example: { id, role }
    logger.info("Gateway: Token verified", { userId: verified.tokendata.id });

    next();
  } catch (error) {
    logError("Gateway: Token verification failed", error.message);
    return res.status(401).json({ message: "Invalid or expired token." });
  }
};

// Add alongside your existing exports in @suryanarayansahu10/sharedutil

// 1. API GATEWAY: Verifies RS256 tokens using public.pem
// export const verifyRs256Token = (keyOrOptions) => {
//   // 1. Supports your existing call: verifyRs256Token(env.JWT_PUBLIC_KEY)
//   const isLegacyString = typeof keyOrOptions === "string";
//   const publicKey = isLegacyString ? keyOrOptions : keyOrOptions?.publicKey;
//   const jwksUri = isLegacyString ? null : keyOrOptions?.jwksUri;
//   const issuer = isLegacyString
//     ? "identity-service"
//     : keyOrOptions?.issuer || "identity-service";

//   const client = jwksUri
//     ? jwksClient({ jwksUri, cache: true, cacheMaxAge: 600000, rateLimit: true })
//     : null;

//   const secretOrKeyProvider = (header, callback) => {
//     if (publicKey) return callback(null, publicKey);
//     if (!client)
//       return callback(new Error("No publicKey or jwksUri configured"));
//     client.getSigningKey(header.kid, (err, key) => {
//       if (err) return callback(err);
//       callback(null, key.getPublicKey());
//     });
//   };
//   return (req, res, next) => {
//     try {
//       const authHeader = req.headers.authorization;
//       const bearerToken = authHeader?.startsWith("Bearer ")
//         ? authHeader.split(" ")[1]
//         : null;
//       const token = req.cookies?.accessToken || bearerToken;

//       if (!token) {
//         logger.warn("Gateway RS256: No token provided.");
//         return res
//           .status(401)
//           .json({ message: "Access Denied. No token provided." });
//       }

//       const verified = jwt.verify(token, publicKey, {
//         algorithms: ["RS256"],
//       });

//       req.user = {
//         id: verified.sub || verified.id || verified._id,
//         email: verified.email,
//         role: verified.role,
//       };

//       logger.info("Gateway RS256: Token verified", { userId: req.user.id });
//       next();
//     } catch (error) {
//       logError(error, { context: "Gateway RS256: Token verification failed" });
//       return res.status(401).json({ message: "Invalid or expired token." });
//     }
//   };
// };

import jwt from "jsonwebtoken";
import jwksClient from "jwks-rsa";
// keep your existing logger and logError imports

export const verifyRs256Token = (keyOrOptions) => {
  // 1. Supports your existing call: verifyRs256Token(env.JWT_PUBLIC_KEY)
  const isLegacyString = typeof keyOrOptions === "string";
  const publicKey = isLegacyString ? keyOrOptions : keyOrOptions?.publicKey;
  const jwksUri = isLegacyString ? null : keyOrOptions?.jwksUri;
  const issuer = isLegacyString
    ? "identity-service"
    : keyOrOptions?.issuer || "identity-service";

  const client = jwksUri
    ? jwksClient({ jwksUri, cache: true, cacheMaxAge: 600000, rateLimit: true })
    : null;

  const secretOrKeyProvider = (header, callback) => {
    if (publicKey) return callback(null, publicKey);
    if (!client)
      return callback(new Error("No publicKey or jwksUri configured"));

    client.getSigningKey(header.kid, (err, key) => {
      if (err) return callback(err);
      callback(null, key.getPublicKey());
    });
  };

  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;
    const token = req.cookies?.accessToken || bearerToken;

    if (!token) {
      logger.warn("Gateway RS256: No token provided.");
      return res
        .status(401)
        .json({ message: "Access Denied. No token provided." });
    }

    // Must use callback form because secretOrKeyProvider is asynchronous
    jwt.verify(
      token,
      secretOrKeyProvider,
      { algorithms: ["RS256"], issuer },
      (error, verified) => {
        if (error) {
          logError(error, {
            context: "Gateway RS256: Token verification failed",
          });
          return res.status(401).json({ message: "Invalid or expired token." });
        }

        // Optional: ensure refresh tokens cannot be used as access tokens
        if (verified.type && verified.type !== "access") {
          logger.warn("Gateway RS256: Invalid token type.", {
            type: verified.type,
          });
          return res.status(401).json({ message: "Invalid token type." });
        }

        req.user = {
          id: verified.sub || verified.id || verified._id,
          email: verified.email,
          role: verified.role,
        };

        logger.info("Gateway RS256: Token verified", { userId: req.user.id });
        next();
      },
    );
  };
};

// 2. MICROSERVICES: Reads user identity headers injected by the API Gateway
export const attachGatewayUser = (internalKey) => (req, res, next) => {
  if (internalKey && req.headers["x-internal-key"] !== internalKey) {
    return res
      .status(403)
      .json({ message: "Forbidden: Direct service access denied" });
  }
  const userId = req.headers["x-user-id"];
  if (!userId) {
    return res
      .status(401)
      .json({ message: "Unauthorized: Missing gateway identity" });
  }

  req.user = {
    id: userId,
    email: req.headers["x-user-email"],
    role: req.headers["x-user-role"],
  };
  next();
};

// 3. MICROSERVICES / GATEWAY: Role check compatible with req.user.id & req.user._id
export const checkUserRole = (allowedRoles) => {
  // Normalize to an uppercase array once when the middleware is initialized
  const normalizedAllowed = (
    Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles]
  ).map((role) => String(role).trim().toUpperCase());

  return (req, res, next) => {
    const userId = req.user?.id || req.user?._id;
    const rawRole = req.user?.role;
    const userRole = rawRole ? String(rawRole).trim().toUpperCase() : null;

    if (!userRole || !normalizedAllowed.includes(userRole)) {
      logger.warn("Role Check: Unauthorized access attempt", {
        userId,
        role: rawRole,
        allowedRoles: normalizedAllowed,
      });
      return res.status(403).json({
        message:
          "Forbidden: You do not have permission to access this resource.",
      });
    }

    logger.info("Role Check: Access granted", { userId, role: userRole });
    next();
  };
};
