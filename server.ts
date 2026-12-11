import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import dns from 'dns';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKSPACE_STORE_FILE = path.resolve(__dirname, '.vendor360-workspace.json');
const AUTH_STORE_FILE = path.resolve(__dirname, '.vendor360-auth.json');
const UPLOADS_DIR = path.resolve(__dirname, '.vendor360-uploads');

try {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
} catch {
  // ignore read-only fs
}

// Session signing key (never written to disk, falls back to random ephemeral 32 bytes)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredCredential {
  userId: string;
  email: string;
  role: string;
  vendorScope: string;
  departmentScope: string;
  salt: string;
  hash: string;
}

interface DynamicUserRecord {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: string;
  vendorScope: string;
  departmentScope: string;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApproveAI: boolean;
  active: boolean;
}

interface AuthStore {
  adminClaimed: boolean;
  strictLoginGate?: boolean;
  disabledUserIds?: string[];
  dynamicUsers?: Record<string, DynamicUserRecord>;
  credentials: Record<string, StoredCredential>;
}

const KNOWN_ROLES: Record<
  string,
  { email: string; role: string; vendorScope: string; departmentScope: string; name: string }
> = {
  'u-admin': {
    name: 'Trần Nguyên (TN)',
    email: 'nguyen.tran@outsourcing-group.vn',
    role: 'Central Group Admin',
    vendorScope: 'ALL',
    departmentScope: 'ALL',
  },
  'u-eqm': {
    name: 'Phạm Hoàng Nam (PN)',
    email: 'nam.pham@outsourcing-group.vn',
    role: 'EQM Department Lead',
    vendorScope: 'ALL',
    departmentScope: 'EQM',
  },
  'u-qa': {
    name: 'Nguyễn Thu Hà (NH)',
    email: 'ha.nguyen@outsourcing-group.vn',
    role: 'Quality Assurance Lead',
    vendorScope: 'ALL',
    departmentScope: 'Quality',
  },
  'u-plan': {
    name: 'Vũ Đức Anh (VA)',
    email: 'anh.vu@outsourcing-group.vn',
    role: 'Production Planner',
    vendorScope: 'ALL',
    departmentScope: 'Production',
  },
  'u-khv': {
    name: 'Park Joon-Ho (PJ)',
    email: 'park.jh@khv-vina.vn',
    role: 'Vendor Manager (KHV)',
    vendorScope: 'KHV',
    departmentScope: 'ALL',
  },
  'u-daal': {
    name: 'Nguyễn Văn Hùng (NH)',
    email: 'hung.nv@daal-vina.vn',
    role: 'Vendor Manager (DAAL)',
    vendorScope: 'DAAL',
    departmentScope: 'ALL',
  },
  'u-dream': {
    name: 'Choi Min-Seok (CM)',
    email: 'choi.ms@dreamtech-vina.vn',
    role: 'Vendor Manager (DREAM TECH)',
    vendorScope: 'DREAM TECH',
    departmentScope: 'ALL',
  },
  'u-ktech': {
    name: 'Lê Minh Khang (LK)',
    email: 'khang.le@ktech-vina.vn',
    role: 'Vendor Manager (KTECH)',
    vendorScope: 'KTECH',
    departmentScope: 'ALL',
  },
  'u-hstec': {
    name: 'Kim Tae-Hyun (KT)',
    email: 'kim.th@hstec-vina.vn',
    role: 'Vendor Manager (HSTEC)',
    vendorScope: 'HSTEC',
    departmentScope: 'ALL',
  },
  'u-hojeong': {
    name: 'Lee Jung-Woo (LJ)',
    email: 'lee.jw@hojeong-vina.vn',
    role: 'Vendor Manager (HOJEONG)',
    vendorScope: 'HOJEONG',
    departmentScope: 'ALL',
  },
  'u-hjvn': {
    name: 'Đặng Hoàng Sơn (DS)',
    email: 'son.dh@hojeongvina.vn',
    role: 'Vendor Manager (HOJEONG VINA)',
    vendorScope: 'HOJEONG VINA',
    departmentScope: 'ALL',
  },
  'u-clerk-khv': {
    name: 'Nguyễn Văn Tài (VT)',
    email: 'tai.nv@khv-vina.vn',
    role: 'Line/QA Clerk (KHV)',
    vendorScope: 'KHV',
    departmentScope: 'Production',
  },
  'u-clerk-daal': {
    name: 'Phạm Quốc Việt (QV)',
    email: 'viet.pq@daal-vina.vn',
    role: 'Line/QA Clerk (DAAL)',
    vendorScope: 'DAAL',
    departmentScope: 'Production',
  },
  'u-clerk-dream': {
    name: 'Trần Thị Mai (TM)',
    email: 'mai.tt@dreamtech-vina.vn',
    role: 'Line/QA Clerk (DREAM TECH)',
    vendorScope: 'DREAM TECH',
    departmentScope: 'Quality',
  },
  'u-clerk-ktech': {
    name: 'Hoàng Tuấn Anh (TA)',
    email: 'anh.ht@ktech-vina.vn',
    role: 'Line/QA Clerk (KTECH)',
    vendorScope: 'KTECH',
    departmentScope: 'Production',
  },
  'u-clerk-hstec': {
    name: 'Vũ Minh Đức (MD)',
    email: 'duc.vm@hstec-vina.vn',
    role: 'Line/QA Clerk (HSTEC)',
    vendorScope: 'HSTEC',
    departmentScope: 'EQM',
  },
  'u-clerk-hojeong': {
    name: 'Bùi Ngọc Lan (NL)',
    email: 'lan.bn@hojeong-vina.vn',
    role: 'Line/QA Clerk (HOJEONG)',
    vendorScope: 'HOJEONG',
    departmentScope: 'Quality',
  },
  'u-clerk-hjvn': {
    name: 'Ngô Thanh Tùng (TT)',
    email: 'tung.nt@hojeongvina.vn',
    role: 'Line/QA Clerk (HOJEONG VINA)',
    vendorScope: 'HOJEONG VINA',
    departmentScope: 'Production',
  },
};

let authStore: AuthStore = {
  adminClaimed: false,
  strictLoginGate: false,
  disabledUserIds: [],
  dynamicUsers: {},
  credentials: {},
};
try {
  if (fs.existsSync(AUTH_STORE_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(AUTH_STORE_FILE, 'utf-8')) as AuthStore;
    if (parsed && typeof parsed.credentials === 'object') {
      authStore = {
        adminClaimed: Boolean(parsed.adminClaimed),
        strictLoginGate: Boolean(parsed.strictLoginGate),
        disabledUserIds: Array.isArray(parsed.disabledUserIds) ? parsed.disabledUserIds : [],
        dynamicUsers: parsed.dynamicUsers && typeof parsed.dynamicUsers === 'object' ? parsed.dynamicUsers : {},
        credentials: parsed.credentials,
      };
    }
  }
} catch {
  authStore = {
    adminClaimed: false,
    strictLoginGate: false,
    disabledUserIds: [],
    dynamicUsers: {},
    credentials: {},
  };
}

function getEffectiveUserMeta(userId: string) {
  if (KNOWN_ROLES[userId]) return KNOWN_ROLES[userId];
  const dyn = authStore.dynamicUsers?.[userId];
  if (dyn) {
    return {
      name: dyn.name,
      email: dyn.email,
      role: dyn.role,
      vendorScope: dyn.vendorScope,
      departmentScope: dyn.departmentScope,
    };
  }
  return null;
}

function saveAuthStore() {
  try {
    fs.writeFileSync(AUTH_STORE_FILE, JSON.stringify(authStore, null, 2), 'utf-8');
  } catch {
    // ignore read-only filesystem
  }
}

function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPasswordHash(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function isEnvPasscodeActive(): boolean {
  const p = process.env.ADMIN_ACCESS_PASSCODE?.trim();
  return Boolean(p && p.length > 0);
}

function isAuthActive(): boolean {
  return isEnvPasscodeActive() || authStore.adminClaimed;
}

interface TokenClaims {
  userId: string;
  role: string;
  vendorScope: string;
  departmentScope: string;
  exp: number;
}

function signSessionToken(claims: Omit<TokenClaims, 'exp'>): string {
  const payload: TokenClaims = {
    ...claims,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyBearerToken(req: express.Request): TokenClaims | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const claims = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenClaims;
    if (!claims || typeof claims.exp !== 'number' || claims.exp < Date.now()) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

function isPrivateIp(ip: string): boolean {
  const ipType = net.isIP(ip);
  if (ipType === 4) {
    const parts = ip.split('.').map((n) => Number(n));
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  } else if (ipType === 6) {
    const lower = ip.toLowerCase();
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.') ||
      lower.startsWith('::ffff:169.254.')
    ) {
      return true;
    }
  }
  return false;
}

async function isSafeOutboundUrl(rawUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    if (net.isIP(host)) {
      return !isPrivateIp(host);
    }
    const resolved = await dns.promises.lookup(host, { all: true });
    if (!resolved || resolved.length === 0) return false;
    return resolved.every((entry) => !isPrivateIp(entry.address));
  } catch {
    return false;
  }
}

let sharedWorkspaceState: {
  updatedAt: string;
  updatedBy: string;
  version: number;
  payload: Record<string, unknown>;
} | null = null;

try {
  if (fs.existsSync(WORKSPACE_STORE_FILE)) {
    const raw = fs.readFileSync(WORKSPACE_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.payload) {
      sharedWorkspaceState = {
        updatedAt: parsed.updatedAt || new Date().toISOString(),
        updatedBy: parsed.updatedBy || 'System',
        version: typeof parsed.version === 'number' ? parsed.version : 1,
        payload: parsed.payload,
      };
    }
  }
} catch {
  sharedWorkspaceState = null;
}

function saveWorkspaceStateToDisk() {
  if (!sharedWorkspaceState) return;
  try {
    fs.writeFileSync(WORKSPACE_STORE_FILE, JSON.stringify(sharedWorkspaceState), 'utf-8');
  } catch {
    // non-fatal if filesystem is read-only
  }
}

// Verify vendor-scoped and role-restricted users only perform permitted mutations
function checkVendorScopeViolation(
  claims: TokenClaims,
  prevPayload: Record<string, unknown> | undefined,
  nextPayload: Record<string, unknown>
): string | null {
  if (!prevPayload) return null;
  const { vendorScope, role } = claims;

  if (role !== 'Central Group Admin') {
    for (const delKey of ['issues', 'ncrs', 'articles', 'kaizens']) {
      const prevArr = Array.isArray(prevPayload[delKey]) ? prevPayload[delKey] : [];
      const nextArr = Array.isArray(nextPayload[delKey]) ? nextPayload[delKey] : [];
      if (nextArr.length < prevArr.length) {
        return `Permission denied (${role}): deleting ${delKey} requires Central Group Admin.`;
      }
    }
  }

  if (role.startsWith('Line/QA Clerk')) {
    for (const createKey of [
      'issues',
      'ncrs',
      'capas',
      'articles',
      'materials',
      'transfers',
      'equipment',
      'mroParts',
      'newModels',
      'shipments',
      'shiftHandovers',
      'aiInsights',
      'kaizens',
      'auditChecksheets',
    ]) {
      const prevArr = Array.isArray(prevPayload[createKey]) ? prevPayload[createKey] : [];
      const nextArr = Array.isArray(nextPayload[createKey]) ? nextPayload[createKey] : [];
      if (nextArr.length > prevArr.length) {
        return `Permission denied (${role}): Line/QA Clerks can update metrics but cannot create new ${createKey} records.`;
      }
    }
    const prevK = Array.isArray(prevPayload.kaizens)
      ? (prevPayload.kaizens as Record<string, unknown>[])
      : [];
    const nextK = Array.isArray(nextPayload.kaizens)
      ? (nextPayload.kaizens as Record<string, unknown>[])
      : [];
    const prevKMap = new Map(prevK.map((k) => [String(k.id || ''), k]));
    for (const nk of nextK) {
      const pk = prevKMap.get(String(nk.id || ''));
      if (!pk) continue;
      if (
        nk.title !== pk.title ||
        nk.monthlySavingsUsd !== pk.monthlySavingsUsd ||
        nk.manhoursSavedMonth !== pk.manhoursSavedMonth ||
        nk.isBestPractice !== pk.isBestPractice ||
        JSON.stringify(nk.scores) !== JSON.stringify(pk.scores) ||
        JSON.stringify(nk.replications) !== JSON.stringify(pk.replications)
      ) {
        return `Permission denied (${role}): Line/QA Clerks may update Before/After measurements, photos, and attachments only.`;
      }
    }
    if (
      JSON.stringify(prevPayload.isoRecords || []) !==
        JSON.stringify(nextPayload.isoRecords || []) ||
      JSON.stringify(prevPayload.auditChecksheets || []) !==
        JSON.stringify(nextPayload.auditChecksheets || [])
    ) {
      return `Permission denied (${role}): ISO certificates and Audit Checksheets require Vendor Manager, QA Lead, or Admin.`;
    }
  }

  if (vendorScope === 'ALL') return null;

  // Transfers & AI insights across other vendors cannot be modified by vendor-scoped accounts
  const prevTransfers = JSON.stringify(Array.isArray(prevPayload.transfers) ? prevPayload.transfers : []);
  const nextTransfers = JSON.stringify(Array.isArray(nextPayload.transfers) ? nextPayload.transfers : []);
  if (prevTransfers !== nextTransfers) {
    return `Vendor scope restriction (${vendorScope}): cross-factory equipment transfers require Group EQM Lead.`;
  }

  const prevAi = Array.isArray(prevPayload.aiInsights)
    ? (prevPayload.aiInsights as Record<string, unknown>[])
    : [];
  const nextAi = Array.isArray(nextPayload.aiInsights)
    ? (nextPayload.aiInsights as Record<string, unknown>[])
    : [];
  if (
    JSON.stringify(prevAi.filter((r) => r.affectedVendor && r.affectedVendor !== vendorScope)) !==
    JSON.stringify(nextAi.filter((r) => r.affectedVendor && r.affectedVendor !== vendorScope))
  ) {
    return `Vendor scope restriction (${vendorScope}): cannot modify AI insights outside your factory.`;
  }

  // Kaizen rules for vendor-scoped users:
  // - Cannot create/modify non-Best-Practice records outside vendorScope
  // - Cannot self-certify own records as Best Practice
  // - For foreign Best Practices, may only update their own vendorScope replication entry
  const prevKaizens = Array.isArray(prevPayload.kaizens)
    ? (prevPayload.kaizens as Record<string, unknown>[])
    : [];
  const nextKaizens = Array.isArray(nextPayload.kaizens)
    ? (nextPayload.kaizens as Record<string, unknown>[])
    : [];
  const prevKaizenMap = new Map(prevKaizens.map((k) => [String(k.id || ''), k]));
  const nextKaizenMap = new Map(nextKaizens.map((k) => [String(k.id || ''), k]));
  for (const pk of prevKaizens) {
    if (pk.vendorId && pk.vendorId !== vendorScope && !nextKaizenMap.has(String(pk.id || ''))) {
      return `Vendor scope restriction (${vendorScope}): cannot remove Kaizen records outside your factory.`;
    }
  }
  for (const nk of nextKaizens) {
    const kid = String(nk.id || '');
    const pk = prevKaizenMap.get(kid);
    if (nk.vendorId === vendorScope) {
      const wasBp = Boolean(pk?.isBestPractice);
      if (!wasBp && (nk.isBestPractice === true || nk.stage === 'Best Practice')) {
        return `Permission denied (${vendorScope}): Best Practice certification requires Group Lead or Admin.`;
      }
      if (pk && JSON.stringify(nk.scores) !== JSON.stringify(pk.scores)) {
        return `Permission denied (${vendorScope}): Kaizen evaluation scoring requires Group Lead or Admin.`;
      }
      if (pk && JSON.stringify(nk.replications) !== JSON.stringify(pk.replications)) {
        return `Permission denied (${vendorScope}): horizontal replication assignment requires Group Lead or Admin.`;
      }
    } else {
      if (!pk || !pk.isBestPractice) {
        return `Vendor scope restriction (${vendorScope}): cannot create or modify Kaizen proposals outside your factory.`;
      }
      const stripOwnRep = (k: Record<string, unknown>) => {
        const reps = Array.isArray(k.replications)
          ? (k.replications as Record<string, unknown>[]).filter((r) => r.vendorId !== vendorScope)
          : [];
        return { ...k, replications: reps };
      };
      if (JSON.stringify(stripOwnRep(nk)) !== JSON.stringify(stripOwnRep(pk))) {
        return `Vendor scope restriction (${vendorScope}): can only update your own factory replication status on Group Best Practices.`;
      }
    }
  }

  const scopedCollections = [
    'lines',
    'equipment',
    'maintenanceEvents',
    'mroParts',
    'ncrs',
    'capas',
    'isoRecords',
    'auditChecksheets',
    'manpowerDepts',
    'materials',
    'newModels',
    'shipments',
    'shiftHandovers',
    'issues',
    'articles',
  ];
  for (const key of scopedCollections) {
    const prevArr = Array.isArray(prevPayload[key])
      ? (prevPayload[key] as Record<string, unknown>[])
      : [];
    const nextArr = Array.isArray(nextPayload[key])
      ? (nextPayload[key] as Record<string, unknown>[])
      : [];
    const prevForeign = JSON.stringify(prevArr.filter((r) => r.vendorId && r.vendorId !== vendorScope));
    const nextForeign = JSON.stringify(nextArr.filter((r) => r.vendorId && r.vendorId !== vendorScope));
    if (prevForeign !== nextForeign) {
      return `Vendor scope restriction (${vendorScope}): cannot modify records outside your factory.`;
    }
  }
  return null;
}

const app = express();
app.use(express.json({ limit: '5mb' }));

// Real-Time Server-Sent Events (SSE) Clients
const sseClients = new Set<{ res: express.Response; clientId: string }>();

function broadcastSse(eventName: string, data: unknown) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.res.write(frame);
    } catch {
      sseClients.delete(client);
    }
  }
}

setInterval(() => {
  for (const client of sseClients) {
    try {
      client.res.write(': ping\n\n');
    } catch {
      sseClients.delete(client);
    }
  }
}, 25000);

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ---------- AUTHENTICATION & RBAC ROUTES ----------
app.get('/api/auth/status', (req, res) => {
  const claims = verifyBearerToken(req);
  res.json({
    authConfigured: isAuthActive(),
    adminClaimed: authStore.adminClaimed,
    envPasscodeActive: isEnvPasscodeActive(),
    strictLoginGate: Boolean(authStore.strictLoginGate && isAuthActive()),
    configuredUserIds: Object.keys(authStore.credentials),
    disabledUserIds: authStore.disabledUserIds || [],
    dynamicUsers: Object.values(authStore.dynamicUsers || {}),
    session: claims
      ? {
          userId: claims.userId,
          role: claims.role,
          vendorScope: claims.vendorScope,
          departmentScope: claims.departmentScope,
        }
      : null,
  });
});

app.post('/api/auth/claim-admin', (req, res) => {
  if (isEnvPasscodeActive()) {
    return res.status(409).json({
      error: 'ADMIN_ACCESS_PASSCODE is set in environment secrets; sign in with that passcode.',
    });
  }
  if (authStore.adminClaimed) {
    return res.status(409).json({
      error: 'Admin credential has already been claimed on this server.',
    });
  }
  const { password } = req.body as { password?: string };
  if (!password || password.trim().length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const meta = KNOWN_ROLES['u-admin'];
  const { salt, hash } = hashPassword(password.trim());
  authStore.adminClaimed = true;
  authStore.credentials['u-admin'] = {
    userId: 'u-admin',
    email: meta.email,
    role: meta.role,
    vendorScope: meta.vendorScope,
    departmentScope: meta.departmentScope,
    salt,
    hash,
  };
  saveAuthStore();

  const token = signSessionToken({
    userId: 'u-admin',
    role: meta.role,
    vendorScope: meta.vendorScope,
    departmentScope: meta.departmentScope,
  });
  return res.json({ ok: true, token, userId: 'u-admin', role: meta.role });
});

app.post('/api/auth/login', (req, res) => {
  const { userId, password } = req.body as { userId?: string; password?: string };
  if (!userId || !password) {
    return res.status(400).json({ error: 'Missing userId or password.' });
  }

  const roleMeta = getEffectiveUserMeta(userId);
  if (!roleMeta) {
    return res.status(401).json({ error: 'Unknown user account.' });
  }
  if ((authStore.disabledUserIds || []).includes(userId)) {
    return res.status(403).json({ error: 'This account has been deactivated by Central Group Admin.' });
  }

  // Env passcode takes precedence for Central Group Admin
  const envPass = process.env.ADMIN_ACCESS_PASSCODE?.trim();
  if (userId === 'u-admin' && envPass) {
    const a = crypto.createHash('sha256').update(password).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    if (!crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ error: 'Invalid admin passcode.' });
    }
    const token = signSessionToken({
      userId,
      role: roleMeta.role,
      vendorScope: roleMeta.vendorScope,
      departmentScope: roleMeta.departmentScope,
    });
    return res.json({ ok: true, token, userId, role: roleMeta.role });
  }

  const cred = authStore.credentials[userId];
  if (!cred || !verifyPasswordHash(password, cred.salt, cred.hash)) {
    return res.status(401).json({ error: 'Invalid credentials or password not yet provisioned by Admin.' });
  }

  const token = signSessionToken({
    userId: cred.userId,
    role: roleMeta.role,
    vendorScope: roleMeta.vendorScope,
    departmentScope: roleMeta.departmentScope,
  });
  return res.json({ ok: true, token, userId: cred.userId, role: roleMeta.role });
});

app.post('/api/auth/set-user-password', (req, res) => {
  const claims = verifyBearerToken(req);
  if (!claims || claims.role !== 'Central Group Admin') {
    return res.status(403).json({ error: 'Only Central Group Admin can provision user passwords.' });
  }
  const { userId, password } = req.body as { userId?: string; password?: string };
  const meta = userId ? getEffectiveUserMeta(userId) : null;
  if (!userId || !meta) {
    return res.status(400).json({ error: 'Invalid target user.' });
  }
  if (!password || password.trim().length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const { salt, hash } = hashPassword(password.trim());
  authStore.credentials[userId] = {
    userId,
    email: meta.email,
    role: meta.role,
    vendorScope: meta.vendorScope,
    departmentScope: meta.departmentScope,
    salt,
    hash,
  };
  saveAuthStore();
  return res.json({ ok: true, userId });
});

app.post('/api/auth/change-password', (req, res) => {
  const claims = verifyBearerToken(req);
  if (!claims) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };
  if (!currentPassword || !newPassword || newPassword.trim().length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  if (claims.userId === 'u-admin' && isEnvPasscodeActive()) {
    return res.status(409).json({
      error: 'Admin password is managed by ADMIN_ACCESS_PASSCODE secret in Settings > Secrets.',
    });
  }
  const cred = authStore.credentials[claims.userId];
  if (!cred || !verifyPasswordHash(currentPassword, cred.salt, cred.hash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }
  const { salt, hash } = hashPassword(newPassword.trim());
  authStore.credentials[claims.userId] = { ...cred, salt, hash };
  saveAuthStore();
  return res.json({ ok: true });
});

app.post('/api/auth/users', (req, res) => {
  const claims = verifyBearerToken(req);
  if (!claims || claims.role !== 'Central Group Admin') {
    return res.status(403).json({ error: 'Only Central Group Admin can create accounts.' });
  }
  const body = req.body as {
    name?: string;
    email?: string;
    tier?: 'Vendor Manager' | 'Line/QA Clerk' | 'Department Lead';
    vendorId?: string;
    departmentScope?: string;
    password?: string;
  };
  const name = body.name?.trim();
  const email = body.email?.trim();
  const vendorId = body.vendorId?.trim() || 'KHV';
  const tier = body.tier || 'Vendor Manager';
  const departmentScope = body.departmentScope?.trim() || 'ALL';
  const password = body.password?.trim();

  if (!name || !email || !password || password.length < 6) {
    return res.status(400).json({ error: 'Name, email, and password (min 6 chars) are required.' });
  }
  const allowedVendors = ['KHV', 'DAAL', 'DREAM TECH', 'KTECH', 'HSTEC', 'HOJEONG', 'HOJEONG VINA'];
  if (tier !== 'Department Lead' && !allowedVendors.includes(vendorId)) {
    return res.status(400).json({ error: 'Invalid vendorId.' });
  }

  const userId = `u-dyn-${crypto.randomBytes(4).toString('hex')}`;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'US';

  const role =
    tier === 'Department Lead'
      ? departmentScope === 'EQM'
        ? 'EQM Department Lead'
        : departmentScope === 'Quality'
          ? 'Quality Assurance Lead'
          : 'Production Planner'
      : `${tier} (${vendorId})`;

  const vendorScope = tier === 'Department Lead' ? 'ALL' : vendorId;
  const isClerk = tier === 'Line/QA Clerk';

  const newUser: DynamicUserRecord = {
    id: userId,
    name,
    initials,
    email,
    role,
    vendorScope,
    departmentScope: tier === 'Department Lead' ? departmentScope : isClerk ? departmentScope : 'ALL',
    canCreate: !isClerk,
    canEdit: !isClerk,
    canDelete: false,
    canApproveAI: tier === 'Department Lead',
    active: true,
  };

  authStore.dynamicUsers = authStore.dynamicUsers || {};
  authStore.dynamicUsers[userId] = newUser;

  const { salt, hash } = hashPassword(password);
  authStore.credentials[userId] = {
    userId,
    email: newUser.email,
    role: newUser.role,
    vendorScope: newUser.vendorScope,
    departmentScope: newUser.departmentScope,
    salt,
    hash,
  };
  saveAuthStore();
  broadcastSse('auth_updated', { userId });
  return res.json({ ok: true, user: newUser });
});

app.patch('/api/auth/users/:userId', (req, res) => {
  const claims = verifyBearerToken(req);
  if (!claims || claims.role !== 'Central Group Admin') {
    return res.status(403).json({ error: 'Only Central Group Admin can modify account status.' });
  }
  const { userId } = req.params;
  if (userId === 'u-admin') {
    return res.status(400).json({ error: 'Cannot deactivate primary Central Group Admin.' });
  }
  if (!getEffectiveUserMeta(userId)) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const { active } = req.body as { active?: boolean };
  if (typeof active === 'boolean') {
    const disabled = new Set(authStore.disabledUserIds || []);
    if (active) disabled.delete(userId);
    else disabled.add(userId);
    authStore.disabledUserIds = Array.from(disabled);
    if (authStore.dynamicUsers?.[userId]) {
      authStore.dynamicUsers[userId].active = active;
    }
    saveAuthStore();
    broadcastSse('auth_updated', { userId, active });
  }
  return res.json({ ok: true, disabledUserIds: authStore.disabledUserIds });
});

app.put('/api/auth/settings', (req, res) => {
  const claims = verifyBearerToken(req);
  if (!claims || claims.role !== 'Central Group Admin') {
    return res.status(403).json({ error: 'Only Central Group Admin can toggle Login Gate.' });
  }
  const { strictLoginGate } = req.body as { strictLoginGate?: boolean };
  if (typeof strictLoginGate === 'boolean') {
    if (strictLoginGate && !isAuthActive()) {
      return res.status(400).json({ error: 'Claim Admin password first before enabling Login Gate.' });
    }
    authStore.strictLoginGate = strictLoginGate;
    saveAuthStore();
    broadcastSse('auth_updated', { strictLoginGate });
  }
  return res.json({ ok: true, strictLoginGate: Boolean(authStore.strictLoginGate) });
});

// ---------- SECURE EVIDENCE & FIELD PHOTO / DOCUMENT UPLOADS ----------
const ALLOWED_UPLOAD_MIME: Record<string, { ext: string; inlineImage?: boolean }> = {
  'image/png': { ext: 'png', inlineImage: true },
  'image/jpeg': { ext: 'jpg', inlineImage: true },
  'image/webp': { ext: 'webp', inlineImage: true },
  'application/pdf': { ext: 'pdf' },
  'text/csv': { ext: 'csv' },
  'text/plain': { ext: 'txt' },
  'application/vnd.ms-excel': { ext: 'xls' },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { ext: 'xlsx' },
  'application/msword': { ext: 'doc' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { ext: 'docx' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { ext: 'pptx' },
};

app.post('/api/uploads', (req, res) => {
  if (isAuthActive() && !verifyBearerToken(req)) {
    return res.status(401).json({ error: 'Authentication required to upload files.' });
  }
  const { filename, mimeType, base64Data } = req.body as {
    filename?: string;
    mimeType?: string;
    base64Data?: string;
  };
  const resolvedMime =
    mimeType && ALLOWED_UPLOAD_MIME[mimeType]
      ? mimeType
      : filename?.toLowerCase().endsWith('.csv')
        ? 'text/csv'
        : filename?.toLowerCase().endsWith('.xlsx')
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : filename?.toLowerCase().endsWith('.xls')
            ? 'application/vnd.ms-excel'
            : filename?.toLowerCase().endsWith('.pdf')
              ? 'application/pdf'
              : '';
  if (!resolvedMime || !ALLOWED_UPLOAD_MIME[resolvedMime] || !base64Data) {
    return res.status(400).json({
      error: 'Allowed formats: PNG, JPG, WEBP, PDF, XLSX, XLS, CSV, DOCX, PPTX, TXT (max 3 MB).',
    });
  }

  const stripped = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const buf = Buffer.from(stripped, 'base64');
  if (buf.length === 0 || buf.length > 3 * 1024 * 1024) {
    return res.status(400).json({ error: 'File size must be between 1 byte and 3 MB.' });
  }

  const ext = ALLOWED_UPLOAD_MIME[resolvedMime].ext;
  const fileId = crypto.randomUUID();
  const safeStoredName = `${fileId}.${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, safeStoredName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    return res.status(400).json({ error: 'Invalid upload path.' });
  }

  try {
    fs.writeFileSync(targetPath, buf);
    const displayName = (filename || `evidence.${ext}`).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    return res.json({
      ok: true,
      id: fileId,
      name: displayName,
      mimeType: resolvedMime,
      url: `/api/uploads/${safeStoredName}`,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to store uploaded file.' });
  }
});

app.get('/api/uploads/:fileName', (req, res) => {
  const { fileName } = req.params;
  if (!/^[a-f0-9-]+\.(png|jpg|jpeg|webp|pdf|csv|txt|xls|xlsx|doc|docx|pptx)$/i.test(fileName)) {
    return res.status(400).json({ error: 'Invalid file identifier.' });
  }
  const resolvedPath = path.resolve(UPLOADS_DIR, fileName);
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
    return res.status(404).json({ error: 'File not found.' });
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  if (!/\.(png|jpg|jpeg|webp|pdf)$/i.test(fileName)) {
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  }
  return res.sendFile(resolvedPath);
});

// ---------- REAL-TIME SSE STREAM ----------
app.get('/api/events', (req, res) => {
  const clientId = String(req.query.clientId || crypto.randomBytes(6).toString('hex'));
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const client = { res, clientId };
  sseClients.add(client);

  res.write(
    `event: init\ndata: ${JSON.stringify({
      connectedClients: sseClients.size,
      version: sharedWorkspaceState?.version ?? 0,
      updatedAt: sharedWorkspaceState?.updatedAt ?? null,
    })}\n\n`
  );

  req.on('close', () => {
    sseClients.delete(client);
  });
});

// ---------- WORKSPACE SYNC (SERVER-AUTHORITATIVE) ----------
app.get('/api/workspace', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
  }
  if (!sharedWorkspaceState) {
    return res.json({ exists: false, state: null });
  }
  return res.json({ exists: true, ...sharedWorkspaceState });
});

app.post('/api/workspace', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims) {
      return res.status(401).json({
        error: 'Authentication required. Please sign in to sync updates to the server.',
      });
    }
    const { payload } = req.body as { payload?: Record<string, unknown> };
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Invalid workspace payload' });
    }
    const scopeError = checkVendorScopeViolation(
      claims,
      sharedWorkspaceState?.payload,
      payload
    );
    if (scopeError) {
      return res.status(403).json({ error: scopeError });
    }
  }

  const { payload, updatedBy, clientId } = req.body as {
    payload?: Record<string, unknown>;
    updatedBy?: string;
    clientId?: string;
  };
  if (!payload || typeof payload !== 'object') {
    return res.status(400).json({ error: 'Invalid workspace payload' });
  }

  const nextVersion = (sharedWorkspaceState?.version ?? 0) + 1;
  sharedWorkspaceState = {
    updatedAt: new Date().toISOString(),
    updatedBy: updatedBy || 'System',
    version: nextVersion,
    payload,
  };
  saveWorkspaceStateToDisk();

  broadcastSse('workspace_updated', {
    updatedAt: sharedWorkspaceState.updatedAt,
    updatedBy: sharedWorkspaceState.updatedBy,
    version: nextVersion,
    clientId: clientId || null,
    requiresSync: isAuthActive(),
    payload: isAuthActive() ? undefined : sharedWorkspaceState.payload,
  });

  return res.json({
    ok: true,
    updatedAt: sharedWorkspaceState.updatedAt,
    version: nextVersion,
  });
});

// ---------- BILINGUAL TRANSLATION VIA GEMINI ----------
app.post('/api/translate', async (req, res) => {
  if (isAuthActive() && !verifyBearerToken(req)) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
    }

    const { targetLang, fields } = req.body as {
      targetLang?: 'ko' | 'vi';
      fields?: Record<string, string>;
    };

    if (!fields || typeof fields !== 'object') {
      return res.status(400).json({ error: 'Missing fields to translate' });
    }

    const dest = targetLang === 'vi' ? 'Vietnamese' : 'Korean (한국어)';
    const keys = Object.keys(fields);
    const properties: Record<string, { type: Type }> = {};
    keys.forEach((k) => {
      properties[k] = { type: Type.STRING };
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Translate the following manufacturing operations JSON values accurately into ${dest}. Preserve all machine codes (e.g., CNC-KTC-014), Vendor IDs (KHV, DAAL, DREAM TECH, KTECH, HSTEC, HOJEONG, HOJEONG VINA), NCR/CAPA IDs, and numerical metrics verbatim:\n${JSON.stringify(fields, null, 2)}`,
      config: {
        systemInstruction:
          'You are a bilingual Vietnamese-Korean manufacturing operations translator specializing in SMT, CNC, EQM, Quality (NCR/CAPA/8D), Manpower, Material, and New Model management.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties,
          required: keys,
        },
      },
    });

    const translated = JSON.parse((response.text ?? '{}').trim());
    return res.json({ translated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Translation failed';
    return res.status(500).json({ error: message });
  }
});

// ---------- OUTBOUND TRANSPORT & 07:30 CRON SCHEDULER ----------
interface CronConfig {
  enabled: boolean;
  time: string;
  lastRunDate: string | null;
  lastRunAt: string | null;
}

const cronConfig: CronConfig = {
  enabled: true,
  time: '07:30',
  lastRunDate: null,
  lastRunAt: null,
};

async function executeOutboundDispatch(params: {
  channel: string;
  title: string;
  summary?: string;
  vendor?: string;
  webhookUrl?: string;
  recipient?: string;
}): Promise<{ status: 'Delivered' | 'Simulated'; detail: string }> {
  const { channel, title, summary, vendor, webhookUrl, recipient } = params;

  if (channel === 'Webhook') {
    if (!webhookUrl || !(await isSafeOutboundUrl(webhookUrl))) {
      return {
        status: 'Simulated',
        detail: 'Webhook URL empty or blocked by private/loopback network guard.',
      };
    }
    try {
      const hookRes = await fetch(webhookUrl.trim(), {
        method: 'POST',
        redirect: 'manual',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `[VENDOR 360° · ${vendor || 'GROUP'}] ${title}\n${summary || ''}`,
          source: 'VENDOR 360° – VENDOR DAILY',
          vendor: vendor || 'ALL',
          timestamp: new Date().toISOString(),
        }),
      });
      return {
        status: hookRes.ok ? 'Delivered' : 'Simulated',
        detail: `Webhook HTTP ${hookRes.status}`,
      };
    } catch {
      return { status: 'Simulated', detail: 'Webhook unreachable; logged locally.' };
    }
  }

  if (channel === 'Email Digest') {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();
    const port = Number(process.env.SMTP_PORT || 587);
    if (host && user && pass) {
      try {
        const transporter = nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: { user, pass },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM?.trim() || user,
          to: recipient || user,
          subject: `[VENDOR DAILY] ${title}`,
          text: `${title}\nVendor scope: ${vendor || 'ALL'}\n\n${summary || ''}`,
        });
        return { status: 'Delivered', detail: 'Sent via SMTP' };
      } catch (err: unknown) {
        return {
          status: 'Simulated',
          detail: err instanceof Error ? err.message : 'SMTP delivery failed; logged locally.',
        };
      }
    }
    return { status: 'Simulated', detail: 'SMTP_HOST/USER/PASS not configured; simulated.' };
  }

  if (channel === 'Zalo OA') {
    const token = process.env.ZALO_OA_ACCESS_TOKEN?.trim();
    const defaultUser = process.env.ZALO_OA_DEFAULT_USER_ID?.trim();
    if (token && defaultUser) {
      try {
        const zRes = await fetch('https://openapi.zalo.me/v3.0/oa/message/cs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: token,
          },
          body: JSON.stringify({
            recipient: { user_id: defaultUser },
            message: { text: `[VENDOR DAILY · ${vendor || 'GROUP'}] ${title}\n${summary || ''}` },
          }),
        });
        return {
          status: zRes.ok ? 'Delivered' : 'Simulated',
          detail: `Zalo OA HTTP ${zRes.status}`,
        };
      } catch {
        return { status: 'Simulated', detail: 'Zalo OA API unreachable.' };
      }
    }
    return { status: 'Simulated', detail: 'ZALO_OA_ACCESS_TOKEN not configured; simulated.' };
  }

  if (channel === 'KakaoWork') {
    const botKey = process.env.KAKAOWORK_BOT_KEY?.trim();
    const convId = process.env.KAKAOWORK_CONVERSATION_ID?.trim();
    if (botKey && convId) {
      try {
        const kRes = await fetch('https://api.kakaowork.com/v1/messages.send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${botKey}`,
          },
          body: JSON.stringify({
            conversation_id: convId,
            text: `[VENDOR DAILY · ${vendor || 'GROUP'}] ${title}\n${summary || ''}`,
          }),
        });
        return {
          status: kRes.ok ? 'Delivered' : 'Simulated',
          detail: `KakaoWork HTTP ${kRes.status}`,
        };
      } catch {
        return { status: 'Simulated', detail: 'KakaoWork API unreachable.' };
      }
    }
    return { status: 'Simulated', detail: 'KAKAOWORK_BOT_KEY not configured; simulated.' };
  }

  return { status: 'Simulated', detail: 'Logged locally' };
}

app.get('/api/integrations/status', (_req, res) => {
  res.json({
    geminiConfigured: Boolean(getGeminiClient()),
    smtpConfigured: Boolean(
      process.env.SMTP_HOST?.trim() &&
        process.env.SMTP_USER?.trim() &&
        process.env.SMTP_PASS?.trim()
    ),
    zaloConfigured: Boolean(
      process.env.ZALO_OA_ACCESS_TOKEN?.trim() && process.env.ZALO_OA_DEFAULT_USER_ID?.trim()
    ),
    kakaoConfigured: Boolean(
      process.env.KAKAOWORK_BOT_KEY?.trim() && process.env.KAKAOWORK_CONVERSATION_ID?.trim()
    ),
    cron: cronConfig,
    connectedSseClients: sseClients.size,
  });
});

app.put('/api/cron/config', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can modify Cron schedule.' });
    }
  }
  const { enabled, time } = req.body as { enabled?: boolean; time?: string };
  if (typeof enabled === 'boolean') cronConfig.enabled = enabled;
  if (time && /^\d{2}:\d{2}$/.test(time.trim())) {
    cronConfig.time = time.trim();
  }
  return res.json({ ok: true, cron: cronConfig });
});

async function runScheduledMorningDigest(trigger: 'auto-cron' | 'manual') {
  const payload = sharedWorkspaceState?.payload || {};
  const vendorsArr = Array.isArray(payload.vendors)
    ? (payload.vendors as { id?: string; healthScore?: number; status?: string }[])
    : [];
  const issuesArr = Array.isArray(payload.issues)
    ? (payload.issues as { status?: string; severity?: string }[])
    : [];
  const openCount = issuesArr.filter((i) => i.status !== 'Đã giải quyết').length;
  const criticalCount = issuesArr.filter(
    (i) => i.status !== 'Đã giải quyết' && i.severity === 'Cao'
  ).length;
  const avgHealth =
    vendorsArr.length > 0
      ? Math.round(
          vendorsArr.reduce((acc, v) => acc + Number(v.healthScore || 85), 0) / vendorsArr.length
        )
      : 84;

  const alertChannels = (payload.alertChannels as Record<string, unknown>) || {};
  const title = `VENDOR DAILY Morning Digest (${cronConfig.time}) — Avg Health ${avgHealth}%`;
  const summary = `Open Issues: ${openCount} (${criticalCount} Critical). Triggered by ${trigger}.`;

  const result = await executeOutboundDispatch({
    channel: 'Email Digest',
    title,
    summary,
    vendor: 'ALL',
    recipient:
      typeof alertChannels.emailRecipients === 'string'
        ? alertChannels.emailRecipients
        : 'board@outsourcing-group.vn',
  });

  const now = new Date();
  cronConfig.lastRunDate = now.toISOString().slice(0, 10);
  cronConfig.lastRunAt = now.toISOString();

  const logEntry = {
    id: `dsp-cron-${Date.now()}`,
    channel: 'Email Digest',
    title: `[CRON ${cronConfig.time}] ${title}`,
    targetVendor: 'ALL',
    recipient:
      typeof alertChannels.emailRecipients === 'string'
        ? alertChannels.emailRecipients
        : 'board@outsourcing-group.vn',
    timestamp: now.toISOString().slice(0, 16).replace('T', ' '),
    status: result.status,
  };

  if (sharedWorkspaceState && Array.isArray(sharedWorkspaceState.payload.dispatchLogs)) {
    sharedWorkspaceState.payload.dispatchLogs = [
      logEntry,
      ...(sharedWorkspaceState.payload.dispatchLogs as unknown[]),
    ].slice(0, 40);
    sharedWorkspaceState.version += 1;
    sharedWorkspaceState.updatedAt = now.toISOString();
    sharedWorkspaceState.updatedBy = '07:30 Cron Scheduler';
    saveWorkspaceStateToDisk();
    broadcastSse('workspace_updated', {
      updatedAt: sharedWorkspaceState.updatedAt,
      updatedBy: sharedWorkspaceState.updatedBy,
      version: sharedWorkspaceState.version,
      clientId: null,
      requiresSync: isAuthActive(),
      payload: isAuthActive() ? undefined : sharedWorkspaceState.payload,
    });
  }

  return { logEntry, detail: result.detail, cron: cronConfig };
}

app.post('/api/cron/run', async (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (claims.vendorScope !== 'ALL' || claims.role.startsWith('Line/QA Clerk')) {
      return res.status(403).json({
        error: `Permission denied (${claims.role}): Group scope required to run manual Morning Digest.`,
      });
    }
  }
  const result = await runScheduledMorningDigest('manual');
  return res.json({ ok: true, ...result });
});

// Check every 30s if Asia/Ho_Chi_Minh HH:MM matches configured dailyDigestTime
setInterval(() => {
  if (!cronConfig.enabled) return;
  const vnTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const parts: Record<string, string> = {};
  vnTime.forEach((p) => {
    parts[p.type] = p.value;
  });
  const todayStr = `${parts.year}-${parts.month}-${parts.day}`;
  const hhmm = `${parts.hour}:${parts.minute}`;
  if (hhmm === cronConfig.time && cronConfig.lastRunDate !== todayStr) {
    runScheduledMorningDigest('auto-cron').catch(() => {
      // ignore scheduler background errors
    });
  }
}, 30000);

app.post('/api/dispatch-alert', async (req, res) => {
  let effectiveVendorScope = 'ALL';
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims) {
      return res.status(401).json({ error: 'Authentication required to dispatch external alerts.' });
    }
    if (claims.role.startsWith('Line/QA Clerk')) {
      return res.status(403).json({ error: 'Permission denied: Line/QA Clerks cannot dispatch external alerts.' });
    }
    effectiveVendorScope = claims.vendorScope;
  }
  const { channel, title, summary, vendor, webhookUrl, recipient } = req.body as {
    channel?: string;
    title?: string;
    summary?: string;
    vendor?: string;
    webhookUrl?: string;
    recipient?: string;
  };
  if (effectiveVendorScope !== 'ALL' && vendor && vendor !== effectiveVendorScope) {
    return res.status(403).json({
      error: `Vendor scope restriction (${effectiveVendorScope}): cannot dispatch alerts for ${vendor}.`,
    });
  }

  const result = await executeOutboundDispatch({
    channel: channel || 'Email Digest',
    title: title || 'VENDOR DAILY Alert',
    summary,
    vendor: effectiveVendorScope !== 'ALL' ? effectiveVendorScope : vendor,
    webhookUrl,
    recipient,
  });

  return res.json({
    ok: true,
    status: result.status,
    detail: result.detail,
    channel,
    recipient: recipient || 'Group Operations',
    timestamp: new Date().toISOString(),
  });
});

// ---------- GEMINI LIVE AI EXECUTIVE ADVISOR ----------
app.post('/api/ai-advisor', async (req, res) => {
  if (isAuthActive() && !verifyBearerToken(req)) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in the environment. Please set it in Settings > Secrets.',
      });
    }

    const { prompt, focusVendor, operationalSnapshot, language } = req.body as {
      prompt?: string;
      focusVendor?: string;
      operationalSnapshot?: unknown;
      language?: 'vi' | 'ko';
    };

    const outputLang = language === 'ko' ? 'Korean (한국어)' : 'Vietnamese';

    const userQuery =
      prompt?.trim() ||
      `Analyze cross-vendor manufacturing risks, equipment-to-output correlations, manpower gaps, and New Model deadlines for ${
        focusVendor && focusVendor !== 'ALL' ? focusVendor : 'all 7 vendors'
      }.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Operational Snapshot (DEMO DATA across 7 manufacturing vendors):\n${JSON.stringify(
        operationalSnapshot ?? {},
        null,
        2
      )}\n\nExecutive Question / Analysis Request:\n${userQuery}`,
      config: {
        systemInstruction: `You are the AI Executive Advisor for VENDOR 360° – VENDOR DAILY (monitoring 7 manufacturing vendors: KHV, DAAL, DREAM TECH, KTECH, HSTEC, HOJEONG, HOJEONG VINA). Respond in ${outputLang} with concise, factual manufacturing operations terminology. Strictly separate verified facts from predictions/hypotheses, never fabricate unverified metrics outside the provided snapshot, and emphasize that human approval is required before executing any operational action.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            capabilityTag: { type: Type.STRING },
            affectedVendor: { type: Type.STRING },
            department: { type: Type.STRING },
            riskLevel: { type: Type.STRING },
            verifiedFacts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            supportingData: { type: Type.STRING },
            predictionOrHypothesis: { type: Type.STRING },
            recommendedAction: { type: Type.STRING },
            responsiblePerson: { type: Type.STRING },
            deadline: { type: Type.STRING },
          },
          required: [
            'title',
            'capabilityTag',
            'affectedVendor',
            'department',
            'riskLevel',
            'verifiedFacts',
            'supportingData',
            'predictionOrHypothesis',
            'recommendedAction',
            'responsiblePerson',
            'deadline',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return res.json({ insight: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate AI Advisor insight';
    return res.status(500).json({ error: message });
  }
});

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VENDOR 360 server listening on http://localhost:${PORT}`);
  });
}

startServer();
