import { SignJWT, jwtVerify } from 'jose';

// Get JWT secret from environment variable or use a default (should be set in production)
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production-min-32-chars';
const JWT_ALGORITHM = 'HS256';

// Ensure JWT_SECRET is at least 32 characters for HS256
const getJWTSecret = () => {
  if (JWT_SECRET.length < 32) {
    console.warn('JWT_SECRET should be at least 32 characters long for security');
  }
  return new TextEncoder().encode(JWT_SECRET);
};

/**
 * Generate a JWT token for a user
 * @param {Object} payload - Token payload (user_id, email, role, etc.)
 * @param {number} expiresIn - Token expiration time in seconds (default: 24 hours)
 * @returns {Promise<string>} JWT token
 */
export async function generateToken(payload, expiresIn = 24 * 60 * 60) {
  const secret = getJWTSecret();
  
  const token = await new SignJWT({
    ...payload,
    iat: Math.floor(Date.now() / 1000), // Issued at time
  })
    .setProtectedHeader({ alg: JWT_ALGORITHM })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expiresIn)
    .sign(secret);

  return token;
}

/**
 * Verify and decode a JWT token
 * @param {string} token - JWT token to verify
 * @returns {Promise<Object>} Decoded token payload
 * @throws {Error} If token is invalid or expired
 */
export async function verifyToken(token) {
  try {
    const secret = getJWTSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: [JWT_ALGORITHM],
    });

    // Check if token is expired (should be handled by jwtVerify, but double-check)
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error('Token has expired');
    }

    return payload;
  } catch (error) {
    if (error.name === 'JWTExpired') {
      throw new Error('Token has expired');
    }
    if (error.name === 'JWTInvalid') {
      throw new Error('Invalid token');
    }
    throw error;
  }
}

/**
 * Extract token from Authorization header
 * @param {string} authHeader - Authorization header value (e.g., "Bearer <token>")
 * @returns {string|null} Extracted token or null
 */
export function extractTokenFromHeader(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

