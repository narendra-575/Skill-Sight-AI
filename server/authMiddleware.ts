import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';

interface FirebaseAppletConfig {
  projectId: string;
}

let cachedProjectId = '';

function getFirebaseProjectId(): string {
  if (cachedProjectId) return cachedProjectId;
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseAppletConfig;
    cachedProjectId = parsed.projectId || '';
  }
  return cachedProjectId;
}

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache = { certs: {}, expiresAt: 0 };

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }

  const response = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase public keys (${response.status})`);
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  const certs = (await response.json()) as Record<string, string>;

  certCache = {
    certs,
    expiresAt: now + maxAgeMs,
  };
  return certs;
}

function decodeBase64Url(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(segment.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
}

function encodeBase64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf-8') : input;
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'skillsight-dev-secret-change-in-production-9f4c2a';
}

export function signLocalJwt(payload: { uid: string; email: string; role?: string }, expiresInSeconds = 60 * 60 * 24 * 7): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = encodeBase64Url(
    JSON.stringify({
      sub: payload.uid,
      email: payload.email,
      role: payload.role || 'student',
      iss: 'skillsight-local',
      iat: nowSec,
      exp: nowSec + expiresInSeconds,
    })
  );
  const sig = crypto.createHmac('sha256', getJwtSecret()).update(`${header}.${body}`).digest();
  return `${header}.${body}.${encodeBase64Url(sig)}`;
}

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  provider?: 'local' | 'firebase';
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export async function verifyFirebaseToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in to run AI evaluations.' });
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    const parts = token.split('.');
    if (parts.length !== 3) {
      res.status(401).json({ error: 'Invalid authentication token format.' });
      return;
    }

    const [encodedHeader, encodedPayload, encodedSig] = parts;
    const header = JSON.parse(decodeBase64Url(encodedHeader).toString('utf-8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(decodeBase64Url(encodedPayload).toString('utf-8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) {
      res.status(401).json({ error: 'Your session token has expired. Please sign in again.' });
      return;
    }

    // Handle local MongoDB HS256 JWT
    if (header.alg === 'HS256') {
      const expectedSig = crypto
        .createHmac('sha256', getJwtSecret())
        .update(`${encodedHeader}.${encodedPayload}`)
        .digest();
      const actualSig = decodeBase64Url(encodedSig);
      if (actualSig.length !== expectedSig.length || !crypto.timingSafeEqual(actualSig, expectedSig)) {
        res.status(401).json({ error: 'Invalid session signature. Please sign in again.' });
        return;
      }
      if (!payload.sub || typeof payload.sub !== 'string') {
        res.status(401).json({ error: 'Token subject missing.' });
        return;
      }
      req.user = {
        uid: payload.sub,
        email: payload.email,
        emailVerified: true,
        provider: 'local',
      };
      next();
      return;
    }

    const projectId = getFirebaseProjectId();
    if (!projectId) {
      res.status(500).json({ error: 'Firebase project configuration is missing on the server.' });
      return;
    }

    if (header.alg !== 'RS256' || !header.kid) {
      res.status(401).json({ error: 'Unsupported token signing algorithm.' });
      return;
    }

    if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) {
      res.status(401).json({ error: 'Token audience or issuer mismatch.' });
      return;
    }

    if (!payload.sub || typeof payload.sub !== 'string') {
      res.status(401).json({ error: 'Token subject missing.' });
      return;
    }

    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) {
      res.status(401).json({ error: 'Signing key not recognized. Please sign in again.' });
      return;
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();
    const signatureValid = verifier.verify(certPem, decodeBase64Url(encodedSig));

    if (!signatureValid) {
      res.status(401).json({ error: 'Token signature verification failed.' });
      return;
    }

    req.user = {
      uid: payload.sub,
      email: payload.email,
      emailVerified: Boolean(payload.email_verified),
      provider: 'firebase',
    };
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(401).json({ error: 'Unable to verify authentication session.' });
  }
}

const rateBuckets = new Map<string, number[]>();

export function aiRateLimiter(maxRequests = 15, windowMs = 60_000) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const key = req.user?.uid || req.ip || 'anonymous';
    const now = Date.now();
    const history = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);

    if (history.length >= maxRequests) {
      res.status(429).json({
        error: 'Evaluation rate limit reached. Please wait a minute before requesting another AI analysis.',
      });
      return;
    }

    history.push(now);
    rateBuckets.set(key, history);
    next();
  };
}
