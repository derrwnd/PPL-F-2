import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Klaim token JWT yang diterbitkan F-1 (POST /auth/login, demo/local-server.js v0.7.0)
export interface UserPayload {
  accountId: string;
  roleCode: string; // COO, CTO, CFO, ADMIN, EMPLOYEE, SPECIALIST, AM, TW, TL, ...
  iat?: number;
  exp?: number;
}

export interface AuthenticatedRequest extends Request {
  user?: UserPayload;
}

export const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: 401, message: 'Sesi berakhir atau token tidak ditemukan.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('CRITICAL: JWT_SECRET belum dikonfigurasi di file .env');
    return res.status(500).json({ code: 500, message: 'Kesalahan konfigurasi server.' });
  }

  try {
    // F-1 menandatangani token dengan HS256; algoritma lain ditolak.
    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });

    if (typeof decoded !== 'object' || !decoded.accountId || !decoded.roleCode) {
      return res.status(401).json({ code: 401, message: 'Token tidak memuat klaim accountId/roleCode.' });
    }

    req.user = {
      accountId: String(decoded.accountId),
      roleCode: String(decoded.roleCode).toUpperCase(),
      iat: decoded.iat,
      exp: decoded.exp,
    };
    return next();
  } catch {
    return res.status(401).json({ code: 401, message: 'Token tidak valid atau telah kadaluwarsa.' });
  }
};

export const requireCOOOrAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ code: 401, message: 'Pengguna belum terautentikasi.' });
  }

  if (req.user.roleCode !== 'COO' && req.user.roleCode !== 'ADMIN') {
    return res.status(403).json({ code: 403, message: 'Anda tidak memiliki izin mengakses data ini.' });
  }

  next();
};
