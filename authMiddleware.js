import jwt from "jsonwebtoken";
import { logger, logError } from "./logger.js";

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
