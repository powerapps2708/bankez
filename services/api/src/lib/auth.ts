import type { FastifyReply, FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';

export interface JwtPayload {
  sub: string;
  displayName: string;
}

function getSecret(): string {
  return process.env.JWT_SECRET ?? 'dev-secret-change-me';
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, getSecret()) as JwtPayload;
}

export function getBearerToken(request: FastifyRequest): string | null {
  const auth = request.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return null;
  return auth.slice(7);
}

export function requireAuth(request: FastifyRequest, reply: FastifyReply): JwtPayload | null {
  const token = getBearerToken(request);
  if (!token) {
    reply.status(401).send({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing token' },
    });
    return null;
  }

  try {
    return verifyToken(token);
  } catch {
    reply.status(401).send({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Invalid token' },
    });
    return null;
  }
}
