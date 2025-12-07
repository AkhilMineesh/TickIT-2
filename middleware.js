import { NextResponse } from "next/server";

/**
 * Security Middleware for TickIT
 *
 * This middleware adds security headers to all responses and can be extended
 * for authentication, rate limiting, and more.
 *
 * Compatible with Next.js 15.5.4
 */
export function middleware(request) {
  const response = NextResponse.next();

  // Get the origin for CSP
  const origin = request.nextUrl.origin;

  // Security Headers
  const securityHeaders = {
    // Prevent MIME type sniffing
    "X-Content-Type-Options": "nosniff",

    // Prevent clickjacking attacks
    "X-Frame-Options": "DENY",

    // Enable XSS protection (legacy browsers)
    "X-XSS-Protection": "1; mode=block",

    // Force HTTPS (1 year)
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",

    // Content Security Policy
    // Note: Adjust based on your needs (CDNs, analytics, etc.)
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // 'unsafe-eval' needed for some Next.js features
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://*.supabase.co https://*.openai.com https://*.googleapis.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),

    // Referrer Policy
    "Referrer-Policy": "strict-origin-when-cross-origin",

    // Permissions Policy (formerly Feature Policy)
    "Permissions-Policy": [
      "geolocation=()",
      "microphone=()",
      "camera=()",
      "payment=()",
      "usb=()",
      "magnetometer=()",
      "gyroscope=()",
      "speaker=()",
    ].join(", "),

    // Remove server information
    "X-Powered-By": "", // Remove X-Powered-By header
  };

  // Apply security headers
  Object.entries(securityHeaders).forEach(([key, value]) => {
    if (value) {
      response.headers.set(key, value);
    } else {
      // Remove header if value is empty
      response.headers.delete(key);
    }
  });

  // TODO: Add rate limiting here
  // TODO: Add JWT authentication here
  // TODO: Add CSRF protection here
  // TODO: Add audit logging here

  return response;
}

/**
 * Configure which routes the middleware should run on
 *
 * Currently runs on all routes except:
 * - Static files (images, fonts, etc.)
 * - API routes (can be added later if needed)
 * - Next.js internal routes
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     * - api routes (optional - uncomment to include)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
    // Uncomment to also apply to API routes:
    // "/api/:path*",
  ],
};
