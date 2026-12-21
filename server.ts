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
const CONNECTORS_STORE_FILE = path.resolve(__dirname, '.vendor360-connectors.json');
const AI_MODELS_STORE_FILE = path.resolve(__dirname, '.vendor360-ai-models.json');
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
    for (const delKey of ['vendors', 'issues', 'ncrs', 'articles', 'kaizens']) {
      const prevArr = Array.isArray(prevPayload[delKey]) ? prevPayload[delKey] : [];
      const nextArr = Array.isArray(nextPayload[delKey]) ? nextPayload[delKey] : [];
      if (nextArr.length < prevArr.length) {
        return `Permission denied (${role}): deleting ${delKey} requires Central Group Admin.`;
      }
    }
    const prevVendors = Array.isArray(prevPayload.vendors)
      ? (prevPayload.vendors as Record<string, unknown>[]).map((v) => String(v.id || ''))
      : [];
    const nextVendors = Array.isArray(nextPayload.vendors)
      ? (nextPayload.vendors as Record<string, unknown>[]).map((v) => String(v.id || ''))
      : [];
    if (
      prevVendors.length !== nextVendors.length ||
      prevVendors.some((id, idx) => nextVendors[idx] !== id)
    ) {
      return `Permission denied (${role}): adding or removing Vendors requires Central Group Admin.`;
    }
    if (
      JSON.stringify(prevPayload.ingestionConfig || null) !==
      JSON.stringify(nextPayload.ingestionConfig || null)
    ) {
      return `Permission denied (${role}): changing Data Ingestion Mode requires Central Group Admin.`;
    }
  }

  if (role.startsWith('Line/QA Clerk')) {
    const prevLines = Array.isArray(prevPayload.lines) ? prevPayload.lines : [];
    const nextLines = Array.isArray(nextPayload.lines) ? nextPayload.lines : [];
    if (nextLines.length !== prevLines.length) {
      return `Permission denied (${role}): adding or removing Production Lines requires Manager, Planner, or Admin.`;
    }
    for (const createKey of [
      'issues',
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

  // NHỊP CẦU OUTSOURCING editorial RBAC for non-Admin roles
  if (role !== 'Central Group Admin') {
    if (Array.isArray(prevPayload.magazineRecognitions)) {
      const prevRecs = JSON.stringify(prevPayload.magazineRecognitions);
      const nextRecs = JSON.stringify(
        Array.isArray(nextPayload.magazineRecognitions) ? nextPayload.magazineRecognitions : []
      );
      if (prevRecs !== nextRecs) {
        return `Permission denied (${role}): updating Employee Recognition board requires Central Group Admin.`;
      }
    }

    if (Array.isArray(prevPayload.magazineArticles)) {
      const prevMag = prevPayload.magazineArticles as Record<string, unknown>[];
      const nextMag = Array.isArray(nextPayload.magazineArticles)
        ? (nextPayload.magazineArticles as Record<string, unknown>[])
        : [];
      const prevMagMap = new Map(prevMag.map((a) => [String(a.id || ''), a]));
      const restrictedStatuses = new Set(['REVIEWING', 'APPROVED', 'PUBLISHED', 'REJECTED', 'ARCHIVED']);
      for (const na of nextMag) {
        const aid = String(na.id || '');
        const pa = prevMagMap.get(aid);
        const nextStatus = String(na.status || 'DRAFT');
        if (!pa) {
          if (restrictedStatuses.has(nextStatus)) {
            return `Permission denied (${role}): new magazine articles must start as DRAFT or SUBMITTED.`;
          }
          if (vendorScope !== 'ALL' && na.vendorId && na.vendorId !== vendorScope) {
            return `Vendor scope restriction (${vendorScope}): cannot submit articles for another vendor.`;
          }
        } else if (pa.status !== nextStatus && restrictedStatuses.has(nextStatus)) {
          return `Permission denied (${role}): approving, publishing, rejecting, or archiving articles requires Central Group Admin.`;
        }
      }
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

function getGeminiClient(apiKeyOverride?: string) {
  const apiKey = apiKeyOverride || process.env.GEMINI_API_KEY;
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

// ---------- MULTI-PROVIDER AI MODEL REGISTRY (NON-SECRET METADATA ONLY) ----------
type AiProviderType = 'gemini' | 'openai' | 'anthropic' | 'deepseek' | 'openai-compatible';
const ALLOWED_AI_SECRET_VARS = [
  'GEMINI_API_KEY',
  'OPENAI_API_KEY',
  'ANTHROPIC_API_KEY',
  'DEEPSEEK_API_KEY',
  'GROQ_API_KEY',
  'CUSTOM_AI_API_KEY',
] as const;
type AllowedAiSecretVar = (typeof ALLOWED_AI_SECRET_VARS)[number];

interface AiModelEntry {
  id: string;
  label: string;
  provider: AiProviderType;
  modelId: string;
  baseUrl?: string;
  secretEnvVar: AllowedAiSecretVar;
  isBuiltIn: boolean;
  createdAt?: string;
}

interface AiModelsStore {
  activeModelId: string;
  customModels: Record<string, AiModelEntry>;
}

const BUILT_IN_AI_MODELS: Record<string, AiModelEntry> = {
  'gemini-4-hydrogen': {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen (Mặc định)',
    provider: 'gemini',
    modelId: 'gemini-4-hydrogen',
    secretEnvVar: 'GEMINI_API_KEY',
    isBuiltIn: true,
  },
  'gemini-3.5-flash-lite': {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    provider: 'gemini',
    modelId: 'gemini-3.5-flash-lite',
    secretEnvVar: 'GEMINI_API_KEY',
    isBuiltIn: true,
  },
};

let aiModelsStore: AiModelsStore = {
  activeModelId: 'gemini-4-hydrogen',
  customModels: {},
};

try {
  if (fs.existsSync(AI_MODELS_STORE_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(AI_MODELS_STORE_FILE, 'utf-8')) as Partial<AiModelsStore>;
    aiModelsStore = {
      activeModelId:
        typeof parsed.activeModelId === 'string' && parsed.activeModelId.trim()
          ? parsed.activeModelId.trim()
          : 'gemini-4-hydrogen',
      customModels:
        parsed.customModels && typeof parsed.customModels === 'object' ? parsed.customModels : {},
    };
  }
} catch {
  aiModelsStore = { activeModelId: 'gemini-4-hydrogen', customModels: {} };
}

function saveAiModelsStore() {
  try {
    fs.writeFileSync(AI_MODELS_STORE_FILE, JSON.stringify(aiModelsStore, null, 2), 'utf-8');
  } catch {
    // ignore read-only filesystem
  }
}

function getAllAiModels(): AiModelEntry[] {
  return [
    ...Object.values(BUILT_IN_AI_MODELS),
    ...Object.values(aiModelsStore.customModels || {}),
  ];
}

function getAiModelEntry(id?: string): AiModelEntry {
  const targetId = id?.trim() || aiModelsStore.activeModelId || 'gemini-4-hydrogen';
  return (
    BUILT_IN_AI_MODELS[targetId] ||
    aiModelsStore.customModels?.[targetId] ||
    BUILT_IN_AI_MODELS[aiModelsStore.activeModelId] ||
    aiModelsStore.customModels?.[aiModelsStore.activeModelId] ||
    BUILT_IN_AI_MODELS['gemini-4-hydrogen']
  );
}

function getAiSecretValue(varName: AllowedAiSecretVar): string | null {
  if (!ALLOWED_AI_SECRET_VARS.includes(varName)) return null;
  const val = process.env[varName]?.trim();
  if (!val || val === 'MY_GEMINI_API_KEY') return null;
  return val;
}

function resolveAiProviderBaseUrl(entry: AiModelEntry): string | null {
  if (entry.provider === 'openai') return 'https://api.openai.com/v1';
  if (entry.provider === 'deepseek') return 'https://api.deepseek.com/v1';
  if (entry.provider === 'anthropic') return 'https://api.anthropic.com/v1';
  if (entry.provider === 'openai-compatible') {
    const raw = (entry.baseUrl || process.env.CUSTOM_AI_BASE_URL || '').trim();
    return raw ? raw.replace(/\/+$/, '') : null;
  }
  return null;
}

function stripJsonCodeFences(rawText: string): string {
  const trimmed = rawText.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

class AiGatewayError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function invokeAiModelJson(params: {
  modelRecordId?: string;
  systemInstruction: string;
  prompt: string;
  geminiSchema?: Record<string, unknown>;
}): Promise<{ parsed: Record<string, unknown>; entry: AiModelEntry }> {
  const entry = getAiModelEntry(params.modelRecordId);
  const apiKey = getAiSecretValue(entry.secretEnvVar);
  if (!apiKey) {
    throw new AiGatewayError(
      503,
      `Biến Secret "${entry.secretEnvVar}" cho model ${entry.label} chưa được cấu hình trong Settings > Secrets.`
    );
  }

  if (entry.provider === 'gemini') {
    const ai = getGeminiClient(apiKey);
    if (!ai) {
      throw new AiGatewayError(503, `${entry.secretEnvVar} is not configured in Settings > Secrets.`);
    }
    const response = await ai.models.generateContent({
      model: entry.modelId,
      contents: params.prompt,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: 'application/json',
        ...(params.geminiSchema ? { responseSchema: params.geminiSchema } : {}),
      },
    });
    const parsed = JSON.parse(stripJsonCodeFences(response.text ?? '{}')) as Record<string, unknown>;
    return { parsed, entry };
  }

  if (entry.provider === 'anthropic') {
    const endpoint = 'https://api.anthropic.com/v1/messages';
    const upstream = await fetch(endpoint, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(25000),
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: entry.modelId,
        max_tokens: 1800,
        system: `${params.systemInstruction}\n\nIMPORTANT: Return strictly valid JSON only without markdown fences or commentary.`,
        messages: [{ role: 'user', content: params.prompt }],
      }),
    });
    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      throw new AiGatewayError(
        502,
        `${entry.label} (${entry.provider}) HTTP ${upstream.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`
      );
    }
    const json = (await upstream.json()) as { content?: { type?: string; text?: string }[] };
    const text = json.content?.find((c) => c.type === 'text')?.text || '{}';
    const parsed = JSON.parse(stripJsonCodeFences(text)) as Record<string, unknown>;
    return { parsed, entry };
  }

  // OpenAI, DeepSeek, or OpenAI-compatible Gateway
  const baseUrl = resolveAiProviderBaseUrl(entry);
  if (!baseUrl) {
    throw new AiGatewayError(
      400,
      `Model ${entry.label} requires an HTTPS Endpoint URL (or CUSTOM_AI_BASE_URL in Secrets).`
    );
  }
  if (!(await isSafeOutboundUrl(baseUrl))) {
    throw new AiGatewayError(
      400,
      `AI endpoint URL for ${entry.label} was blocked because private/local IPs or non-HTTP(S) schemes are not allowed.`
    );
  }
  const chatUrl = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
  const upstream = await fetch(chatUrl, {
    method: 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(25000),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: entry.modelId,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `${params.systemInstruction}\n\nIMPORTANT: Return strictly valid JSON object only.`,
        },
        { role: 'user', content: params.prompt },
      ],
    }),
  });
  if (!upstream.ok) {
    const errText = await upstream.text().catch(() => '');
    throw new AiGatewayError(
      502,
      `${entry.label} (${entry.provider}) HTTP ${upstream.status}${errText ? `: ${errText.slice(0, 180)}` : ''}`
    );
  }
  const json = (await upstream.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(stripJsonCodeFences(content)) as Record<string, unknown>;
  return { parsed, entry };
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
  const workspaceVendors = Array.isArray(sharedWorkspaceState?.payload?.vendors)
    ? (sharedWorkspaceState.payload.vendors as Record<string, unknown>[])
        .map((v) => String(v.id || '').trim())
        .filter(Boolean)
    : [];
  const defaultVendors = ['KHV', 'DAAL', 'DREAM TECH', 'KTECH', 'HSTEC', 'HOJEONG', 'HOJEONG VINA'];
  const knownVendors = new Set([...defaultVendors, ...workspaceVendors]);
  const validFormat = /^[A-Z0-9][A-Z0-9 _-]{1,23}$/i.test(vendorId);
  if (tier !== 'Department Lead' && (!knownVendors.has(vendorId) && !validFormat)) {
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

// ---------- BILINGUAL TRANSLATION VIA CONFIGURED AI MODEL ----------
app.post('/api/translate', async (req, res) => {
  if (isAuthActive() && !verifyBearerToken(req)) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const { targetLang, fields, modelRecordId } = req.body as {
      targetLang?: 'ko' | 'vi';
      fields?: Record<string, string>;
      modelRecordId?: string;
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

    const { parsed, entry } = await invokeAiModelJson({
      modelRecordId,
      systemInstruction:
        'You are a bilingual Vietnamese-Korean manufacturing operations translator specializing in SMT, CNC, EQM, Quality (NCR/CAPA/8D), Manpower, Material, and New Model management. Output a JSON object with the exact same keys as the input.',
      prompt: `Translate the following manufacturing operations JSON values accurately into ${dest}. Preserve all machine codes (e.g., CNC-KTC-014), Vendor IDs (KHV, DAAL, DREAM TECH, KTECH, HSTEC, HOJEONG, HOJEONG VINA), NCR/CAPA IDs, and numerical metrics verbatim:\n${JSON.stringify(fields, null, 2)}`,
      geminiSchema: {
        type: Type.OBJECT,
        properties,
        required: keys,
      },
    });

    return res.json({ translated: parsed, usedModel: entry.label });
  } catch (err: unknown) {
    if (err instanceof AiGatewayError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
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

// ---------- LOCAL ERP / MES CONNECTOR GATEWAY (BUILT-IN + CUSTOM SYSTEMS) ----------
type ConnectorSystemId = string;
type ConnectorCategory = 'ERP' | 'MES' | 'WMS' | 'SPC / QMS' | 'CMMS' | 'Custom';

interface ConnectorSystemMeta {
  id: ConnectorSystemId;
  label: string;
  envPrefix?: 'VOMS_PRO' | 'ETMS_PRO' | 'GMES';
  category: ConnectorCategory;
  isBuiltIn: boolean;
  createdAt?: string;
}

const BUILT_IN_CONNECTOR_SYSTEMS: Record<string, ConnectorSystemMeta> = {
  'voms-pro': {
    id: 'voms-pro',
    label: 'VOMS PRO',
    envPrefix: 'VOMS_PRO',
    category: 'ERP',
    isBuiltIn: true,
  },
  'etms-pro': {
    id: 'etms-pro',
    label: 'ETMS PRO',
    envPrefix: 'ETMS_PRO',
    category: 'ERP',
    isBuiltIn: true,
  },
  gmes: {
    id: 'gmes',
    label: 'GMES',
    envPrefix: 'GMES',
    category: 'MES',
    isBuiltIn: true,
  },
};

interface ConnectorLastStatus {
  lastIngestAt: string | null;
  lastVendorId: string | null;
  lastRecordCount: number;
  lastMode: 'push' | 'pull' | 'test' | null;
  lastSummary: string | null;
}

interface ConnectorLogEntry {
  id: string;
  systemId: ConnectorSystemId;
  systemLabel: string;
  mode: 'push' | 'pull' | 'test';
  vendorId: string;
  appliedCount: number;
  timestamp: string;
  summary: string;
}

interface ConnectorsStore {
  customSystems: Record<string, ConnectorSystemMeta>;
  pullUrls: Record<string, string>;
  keys: Record<string, { salt: string; hash: string; prefix: string; createdAt: string }>;
  lastStatus: Record<string, ConnectorLastStatus>;
  ingestLogs: ConnectorLogEntry[];
}

function emptyConnectorStatus(): ConnectorLastStatus {
  return {
    lastIngestAt: null,
    lastVendorId: null,
    lastRecordCount: 0,
    lastMode: null,
    lastSummary: null,
  };
}

function defaultConnectorsStore(): ConnectorsStore {
  return {
    customSystems: {},
    pullUrls: {},
    keys: {},
    lastStatus: {
      'voms-pro': emptyConnectorStatus(),
      'etms-pro': emptyConnectorStatus(),
      gmes: emptyConnectorStatus(),
    },
    ingestLogs: [],
  };
}

let connectorsStore: ConnectorsStore = defaultConnectorsStore();
try {
  if (fs.existsSync(CONNECTORS_STORE_FILE)) {
    const parsed = JSON.parse(fs.readFileSync(CONNECTORS_STORE_FILE, 'utf-8')) as Partial<ConnectorsStore>;
    const defaults = defaultConnectorsStore();
    connectorsStore = {
      customSystems:
        parsed.customSystems && typeof parsed.customSystems === 'object' ? parsed.customSystems : {},
      pullUrls: parsed.pullUrls && typeof parsed.pullUrls === 'object' ? parsed.pullUrls : {},
      keys: parsed.keys && typeof parsed.keys === 'object' ? parsed.keys : {},
      lastStatus: { ...defaults.lastStatus, ...(parsed.lastStatus || {}) },
      ingestLogs: Array.isArray(parsed.ingestLogs) ? parsed.ingestLogs.slice(0, 30) : [],
    };
  }
} catch {
  connectorsStore = defaultConnectorsStore();
}

function saveConnectorsStore() {
  try {
    fs.writeFileSync(CONNECTORS_STORE_FILE, JSON.stringify(connectorsStore, null, 2), 'utf-8');
  } catch {
    // ignore read-only filesystem
  }
}

function getAllConnectorSystems(): ConnectorSystemMeta[] {
  return [
    ...Object.values(BUILT_IN_CONNECTOR_SYSTEMS),
    ...Object.values(connectorsStore.customSystems || {}),
  ];
}

function getConnectorMeta(systemId: string): ConnectorSystemMeta | null {
  if (BUILT_IN_CONNECTOR_SYSTEMS[systemId]) return BUILT_IN_CONNECTOR_SYSTEMS[systemId];
  return connectorsStore.customSystems?.[systemId] || null;
}

function getConnectorPullUrl(meta: ConnectorSystemMeta): string | undefined {
  if (meta.envPrefix) {
    const envVal = process.env[`${meta.envPrefix}_PULL_URL`]?.trim();
    if (envVal) return envVal;
  }
  const customVal = connectorsStore.pullUrls?.[meta.id]?.trim();
  return customVal || undefined;
}

function getSafeHostPreview(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl).hostname;
  } catch {
    return null;
  }
}

function constantTimeSecretEqual(a: string, b: string): boolean {
  const hA = crypto.createHash('sha256').update(a, 'utf-8').digest();
  const hB = crypto.createHash('sha256').update(b, 'utf-8').digest();
  return crypto.timingSafeEqual(hA, hB);
}

function isConnectorKeyConfigured(meta: ConnectorSystemMeta): boolean {
  const envSpecific = meta.envPrefix ? process.env[`${meta.envPrefix}_API_KEY`]?.trim() : undefined;
  const envGlobal = process.env.LOCAL_CONNECTOR_API_KEY?.trim();
  return Boolean(envSpecific || envGlobal || connectorsStore.keys[meta.id]);
}

function verifyConnectorKey(meta: ConnectorSystemMeta, providedKey: string): boolean {
  const clean = providedKey.trim();
  if (!clean) return false;
  const envSpecific = meta.envPrefix ? process.env[`${meta.envPrefix}_API_KEY`]?.trim() : undefined;
  if (envSpecific && constantTimeSecretEqual(clean, envSpecific)) return true;
  const envGlobal = process.env.LOCAL_CONNECTOR_API_KEY?.trim();
  if (envGlobal && constantTimeSecretEqual(clean, envGlobal)) return true;
  const stored = connectorsStore.keys[meta.id];
  if (stored && verifyPasswordHash(clean, stored.salt, stored.hash)) return true;
  return false;
}

interface SanitizedConnectorBatch {
  vendorId: string;
  lines: {
    lineCode: string;
    actualQty: number;
    plannedQty?: number;
    status?: 'Running' | 'Test / Setup' | 'Stopped';
    downtimeMinutes?: number;
  }[];
  equipment: {
    machineCode: string;
    status: 'Running' | 'Breakdown' | 'Maintenance' | 'Setup';
    availabilityPct?: number;
  }[];
  materials: {
    materialCode: string;
    availableQty: number;
  }[];
  ncrs: {
    id: string;
    status: 'Open' | 'Investigating' | 'Verified' | 'Closed';
    defectQty?: number;
  }[];
  manpower?: {
    actual: number;
    planned?: number;
  };
}

function sanitizeConnectorBatch(rawBody: unknown): { batch?: SanitizedConnectorBatch; error?: string } {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { error: 'JSON object payload required.' };
  }
  const body = rawBody as Record<string, unknown>;
  const rawVendor = typeof body.vendorId === 'string' ? body.vendorId.trim().toUpperCase() : '';
  if (!rawVendor || !/^[A-Z0-9][A-Z0-9 _-]{1,23}$/.test(rawVendor) || rawVendor === 'ALL') {
    return { error: 'Valid vendorId (2–24 alphanumeric chars) is required.' };
  }

  const linesRaw = Array.isArray(body.lines) ? body.lines.slice(0, 200) : [];
  const lines = linesRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const lineCode = typeof r.lineCode === 'string' ? r.lineCode.trim().slice(0, 40) : '';
      const actualQty = Number(r.actualQty);
      if (!lineCode || !Number.isFinite(actualQty) || actualQty < 0) return null;
      const plannedQty = Number(r.plannedQty);
      const downtime = Number(r.downtimeMinutes);
      const st = r.status;
      const status: 'Running' | 'Test / Setup' | 'Stopped' | undefined =
        st === 'Running' || st === 'Test / Setup' || st === 'Stopped' ? st : undefined;
      return {
        lineCode,
        actualQty: Math.min(10000000, Math.round(actualQty)),
        plannedQty:
          Number.isFinite(plannedQty) && plannedQty > 0
            ? Math.min(10000000, Math.round(plannedQty))
            : undefined,
        status,
        downtimeMinutes:
          Number.isFinite(downtime) && downtime >= 0
            ? Math.min(1440, Math.round(downtime))
            : undefined,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const eqRaw = Array.isArray(body.equipment) ? body.equipment.slice(0, 200) : [];
  const equipment = eqRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const machineCode = typeof r.machineCode === 'string' ? r.machineCode.trim().slice(0, 40) : '';
      const st = r.status;
      const status: 'Running' | 'Breakdown' | 'Maintenance' | 'Setup' | null =
        st === 'Running' || st === 'Breakdown' || st === 'Maintenance' || st === 'Setup'
          ? st
          : null;
      if (!machineCode || !status) return null;
      const avail = Number(r.availabilityPct);
      return {
        machineCode,
        status,
        availabilityPct:
          Number.isFinite(avail) && avail >= 0
            ? Math.max(0, Math.min(100, Number(avail.toFixed(1))))
            : undefined,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const matRaw = Array.isArray(body.materials) ? body.materials.slice(0, 200) : [];
  const materials = matRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const materialCode =
        typeof r.materialCode === 'string' ? r.materialCode.trim().slice(0, 40) : '';
      const availableQty = Number(r.availableQty);
      if (!materialCode || !Number.isFinite(availableQty) || availableQty < 0) return null;
      return {
        materialCode,
        availableQty: Math.min(100000000, Math.round(availableQty)),
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const ncrRaw = Array.isArray(body.ncrs) ? body.ncrs.slice(0, 200) : [];
  const ncrs = ncrRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      const id = typeof r.id === 'string' ? r.id.trim().slice(0, 40) : '';
      const st = r.status;
      const status: 'Open' | 'Investigating' | 'Verified' | 'Closed' | null =
        st === 'Open' || st === 'Investigating' || st === 'Verified' || st === 'Closed' ? st : null;
      if (!id || !status) return null;
      const defectQty = Number(r.defectQty);
      return {
        id,
        status,
        defectQty:
          Number.isFinite(defectQty) && defectQty >= 0
            ? Math.min(1000000, Math.round(defectQty))
            : undefined,
      };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  let manpower: { actual: number; planned?: number } | undefined;
  if (body.manpower && typeof body.manpower === 'object' && !Array.isArray(body.manpower)) {
    const mp = body.manpower as Record<string, unknown>;
    const actual = Number(mp.actual);
    if (Number.isFinite(actual) && actual >= 0) {
      const planned = Number(mp.planned);
      manpower = {
        actual: Math.min(10000, Math.round(actual)),
        planned:
          Number.isFinite(planned) && planned > 0
            ? Math.min(10000, Math.round(planned))
            : undefined,
      };
    }
  }

  const totalItems =
    lines.length + equipment.length + materials.length + ncrs.length + (manpower ? 1 : 0);
  if (totalItems === 0) {
    return {
      error: 'No valid records found (expected at least one of lines, equipment, materials, ncrs, or manpower).',
    };
  }

  return {
    batch: {
      vendorId: rawVendor,
      lines,
      equipment,
      materials,
      ncrs,
      manpower,
    },
  };
}

function mergeConnectorBatchIntoWorkspace(
  payload: Record<string, unknown>,
  batch: SanitizedConnectorBatch
): number {
  let applied = 0;

  if (batch.lines.length > 0 && Array.isArray(payload.lines)) {
    const list = payload.lines as Record<string, unknown>[];
    payload.lines = list.map((line) => {
      if (String(line.vendorId || '').toUpperCase() !== batch.vendorId) return line;
      const match = batch.lines.find(
        (u) => u.lineCode.toLowerCase() === String(line.lineCode || '').toLowerCase()
      );
      if (!match) return line;
      applied += 1;
      const nextPlanned = match.plannedQty ?? Number(line.plannedQty || 40000);
      const nextStatus = match.status ?? (String(line.status || 'Running') as 'Running' | 'Test / Setup' | 'Stopped');
      const nextOee =
        nextStatus === 'Stopped'
          ? Math.max(40, Math.round((match.actualQty / Math.max(1, nextPlanned)) * 80))
          : Math.min(99, Math.round((match.actualQty / Math.max(1, nextPlanned)) * 100));
      return {
        ...line,
        actualQty: match.actualQty,
        plannedQty: nextPlanned,
        status: nextStatus,
        oee: nextOee,
        downtimeMinutes: match.downtimeMinutes ?? line.downtimeMinutes,
      };
    });
  }

  if (batch.equipment.length > 0 && Array.isArray(payload.equipment)) {
    const list = payload.equipment as Record<string, unknown>[];
    payload.equipment = list.map((eq) => {
      if (String(eq.vendorId || '').toUpperCase() !== batch.vendorId) return eq;
      const match = batch.equipment.find(
        (u) => u.machineCode.toLowerCase() === String(eq.machineCode || '').toLowerCase()
      );
      if (!match) return eq;
      applied += 1;
      return {
        ...eq,
        status: match.status,
        availabilityPct: match.availabilityPct ?? eq.availabilityPct,
      };
    });
  }

  if (batch.materials.length > 0 && Array.isArray(payload.materials)) {
    const list = payload.materials as Record<string, unknown>[];
    payload.materials = list.map((mat) => {
      if (String(mat.vendorId || '').toUpperCase() !== batch.vendorId) return mat;
      const match = batch.materials.find(
        (u) => u.materialCode.toLowerCase() === String(mat.materialCode || '').toLowerCase()
      );
      if (!match) return mat;
      applied += 1;
      const demand = Number(mat.demandQty || 0);
      const shortageQty = Math.max(0, demand - match.availableQty);
      const prevStatus = String(mat.purchaseStatus || 'Sufficient');
      return {
        ...mat,
        availableQty: match.availableQty,
        shortageQty,
        purchaseStatus:
          shortageQty === 0
            ? 'Sufficient'
            : prevStatus === 'Sufficient'
              ? 'PO Pending'
              : prevStatus,
      };
    });
  }

  if (batch.ncrs.length > 0 && Array.isArray(payload.ncrs)) {
    const list = payload.ncrs as Record<string, unknown>[];
    payload.ncrs = list.map((ncr) => {
      if (String(ncr.vendorId || '').toUpperCase() !== batch.vendorId) return ncr;
      const match = batch.ncrs.find(
        (u) => u.id.toLowerCase() === String(ncr.id || '').toLowerCase()
      );
      if (!match) return ncr;
      applied += 1;
      return {
        ...ncr,
        status: match.status,
        defectQty: match.defectQty ?? ncr.defectQty,
      };
    });
  }

  if (batch.manpower && Array.isArray(payload.manpowerDepts)) {
    const list = payload.manpowerDepts as Record<string, unknown>[];
    payload.manpowerDepts = list.map((mp) => {
      if (String(mp.vendorId || '').toUpperCase() !== batch.vendorId) return mp;
      applied += 1;
      const nextPlanned = batch.manpower!.planned ?? Number(mp.planned || 100);
      return {
        ...mp,
        actual: batch.manpower!.actual,
        planned: nextPlanned,
        shortage: Math.max(0, nextPlanned - batch.manpower!.actual),
      };
    });
  }

  return applied;
}

function recordAndBroadcastConnectorBatch(
  meta: ConnectorSystemMeta,
  mode: 'push' | 'pull' | 'test',
  batch: SanitizedConnectorBatch
) {
  const nowIso = new Date().toISOString();
  let appliedCount =
    batch.lines.length +
    batch.equipment.length +
    batch.materials.length +
    batch.ncrs.length +
    (batch.manpower ? 1 : 0);

  if (sharedWorkspaceState && sharedWorkspaceState.payload) {
    const matched = mergeConnectorBatchIntoWorkspace(sharedWorkspaceState.payload, batch);
    if (matched > 0) appliedCount = matched;
    if (Array.isArray(sharedWorkspaceState.payload.auditLogs)) {
      sharedWorkspaceState.payload.auditLogs = [
        {
          id: `log-api-${Date.now()}`,
          timestamp: nowIso.slice(0, 16).replace('T', ' '),
          user: `${meta.label} API Gateway`,
          role: 'Local ERP Bridge',
          action: `API ${mode.toUpperCase()} (${meta.label})`,
          target: `${batch.vendorId} · ${appliedCount} records`,
        },
        ...(sharedWorkspaceState.payload.auditLogs as unknown[]),
      ].slice(0, 60);
    }
    sharedWorkspaceState.version += 1;
    sharedWorkspaceState.updatedAt = nowIso;
    sharedWorkspaceState.updatedBy = `${meta.label} Local API`;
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

  const summary = `${batch.vendorId}: ${appliedCount} bản ghi (${[
    batch.lines.length ? `${batch.lines.length} Line` : null,
    batch.equipment.length ? `${batch.equipment.length} EQM` : null,
    batch.materials.length ? `${batch.materials.length} Mat` : null,
    batch.ncrs.length ? `${batch.ncrs.length} NCR` : null,
    batch.manpower ? `MP ${batch.manpower.actual}` : null,
  ]
    .filter(Boolean)
    .join(', ')})`;

  const logEntry: ConnectorLogEntry = {
    id: `con-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    systemId: meta.id,
    systemLabel: meta.label,
    mode,
    vendorId: batch.vendorId,
    appliedCount,
    timestamp: nowIso,
    summary,
  };

  connectorsStore.lastStatus[meta.id] = {
    lastIngestAt: nowIso,
    lastVendorId: batch.vendorId,
    lastRecordCount: appliedCount,
    lastMode: mode,
    lastSummary: summary,
  };
  connectorsStore.ingestLogs = [logEntry, ...connectorsStore.ingestLogs].slice(0, 30);
  saveConnectorsStore();

  broadcastSse('connector_ingested', {
    systemId: meta.id,
    systemLabel: meta.label,
    mode,
    vendorId: batch.vendorId,
    appliedCount,
    timestamp: nowIso,
    summary,
    batch: isAuthActive() ? undefined : batch,
  });

  return { appliedCount, timestamp: nowIso, logEntry };
}

app.get('/api/connectors/status', (req, res) => {
  if (isAuthActive() && !verifyBearerToken(req)) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const systems = getAllConnectorSystems().map((meta) => {
    const st = connectorsStore.lastStatus[meta.id] || emptyConnectorStatus();
    const pullUrlRaw = getConnectorPullUrl(meta);
    const hasEnvSecret = Boolean(
      (meta.envPrefix && process.env[`${meta.envPrefix}_API_KEY`]?.trim()) ||
        process.env.LOCAL_CONNECTOR_API_KEY?.trim()
    );
    return {
      id: meta.id,
      label: meta.label,
      category: meta.category,
      isBuiltIn: meta.isBuiltIn,
      ingestPath: `/api/connectors/${meta.id}/ingest`,
      pullPath: `/api/connectors/${meta.id}/pull`,
      keyConfigured: isConnectorKeyConfigured(meta),
      keyPrefix: connectorsStore.keys[meta.id]?.prefix || (hasEnvSecret ? 'ENV_SECRET' : null),
      pullUrlConfigured: Boolean(pullUrlRaw),
      pullHost: getSafeHostPreview(pullUrlRaw),
      lastIngestAt: st.lastIngestAt,
      lastVendorId: st.lastVendorId,
      lastRecordCount: st.lastRecordCount,
      lastMode: st.lastMode,
      lastSummary: st.lastSummary,
    };
  });
  return res.json({
    systems,
    ingestLogs: connectorsStore.ingestLogs.slice(0, 15),
  });
});

app.post('/api/connectors', async (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can add local connector systems.' });
    }
  }
  const body = (req.body || {}) as {
    label?: string;
    id?: string;
    category?: string;
    pullUrl?: string;
  };
  const label = typeof body.label === 'string' ? body.label.trim().replace(/\s+/g, ' ').slice(0, 40) : '';
  if (label.length < 2) {
    return res.status(400).json({ error: 'System name must be at least 2 characters (e.g. SAP ERP).' });
  }

  const rawSlug = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : label;
  const slug = rawSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);

  if (!slug || slug.length < 2 || !/^[a-z0-9][a-z0-9-]{1,31}$/.test(slug)) {
    return res.status(400).json({ error: 'Invalid connector code slug (use letters, numbers, dashes).' });
  }

  if (getConnectorMeta(slug)) {
    return res.status(409).json({ error: `Connector port "${slug}" already exists.` });
  }

  const allExisting = getAllConnectorSystems();
  if (allExisting.some((s) => s.label.toLowerCase() === label.toLowerCase())) {
    return res.status(409).json({ error: `Connector "${label}" already exists.` });
  }
  if (Object.keys(connectorsStore.customSystems || {}).length >= 30) {
    return res.status(400).json({ error: 'Maximum 30 custom local connector systems reached.' });
  }

  const allowedCategories: ConnectorCategory[] = ['ERP', 'MES', 'WMS', 'SPC / QMS', 'CMMS', 'Custom'];
  const category: ConnectorCategory = allowedCategories.includes(body.category as ConnectorCategory)
    ? (body.category as ConnectorCategory)
    : 'ERP';

  const pullUrl = typeof body.pullUrl === 'string' ? body.pullUrl.trim() : '';
  if (pullUrl) {
    if (!(await isSafeOutboundUrl(pullUrl))) {
      return res.status(400).json({
        error:
          'Pull URL must be a valid public HTTPS/HTTP endpoint (private/LAN/localhost IPs are blocked; leave Pull URL empty and use Push /ingest from LAN).',
      });
    }
    connectorsStore.pullUrls[slug] = pullUrl;
  }

  const newMeta: ConnectorSystemMeta = {
    id: slug,
    label,
    category,
    isBuiltIn: false,
    createdAt: new Date().toISOString(),
  };

  connectorsStore.customSystems[slug] = newMeta;
  connectorsStore.lastStatus[slug] = emptyConnectorStatus();
  saveConnectorsStore();
  broadcastSse('connectors_updated', { action: 'added', systemId: slug });

  return res.json({
    ok: true,
    system: {
      id: newMeta.id,
      label: newMeta.label,
      category: newMeta.category,
      isBuiltIn: false,
      ingestPath: `/api/connectors/${newMeta.id}/ingest`,
      pullPath: `/api/connectors/${newMeta.id}/pull`,
      keyConfigured: false,
      keyPrefix: null,
      pullUrlConfigured: Boolean(pullUrl),
      pullHost: getSafeHostPreview(pullUrl),
      ...emptyConnectorStatus(),
    },
  });
});

app.delete('/api/connectors/:systemId', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can remove local connector systems.' });
    }
  }
  const sysId = req.params.systemId;
  if (BUILT_IN_CONNECTOR_SYSTEMS[sysId]) {
    return res.status(400).json({ error: 'Built-in core connectors (VOMS PRO, ETMS PRO, GMES) cannot be deleted.' });
  }
  if (!connectorsStore.customSystems[sysId]) {
    return res.status(404).json({ error: 'Custom connector system not found.' });
  }
  delete connectorsStore.customSystems[sysId];
  delete connectorsStore.keys[sysId];
  delete connectorsStore.pullUrls[sysId];
  delete connectorsStore.lastStatus[sysId];
  saveConnectorsStore();
  broadcastSse('connectors_updated', { action: 'removed', systemId: sysId });
  return res.json({ ok: true, systemId: sysId });
});

app.post('/api/connectors/:systemId/key', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can generate connector API keys.' });
    }
  }
  const sysId = req.params.systemId;
  const meta = getConnectorMeta(sysId);
  if (!meta) {
    return res.status(404).json({ error: 'Unknown connector system.' });
  }
  const keyTag = meta.id.replace(/[^a-z0-9]/g, '').slice(0, 10) || 'local';
  const rawKey = `v360_${keyTag}_${crypto.randomBytes(18).toString('hex')}`;
  const { salt, hash } = hashPassword(rawKey);
  const prefix = `${rawKey.slice(0, 16)}…`;
  connectorsStore.keys[sysId] = {
    salt,
    hash,
    prefix,
    createdAt: new Date().toISOString(),
  };
  saveConnectorsStore();
  broadcastSse('connectors_updated', { action: 'key_rotated', systemId: sysId });
  return res.json({
    ok: true,
    systemId: sysId,
    apiKey: rawKey,
    prefix,
  });
});

type IngestionModuleKey = 'production' | 'eqm' | 'quality' | 'manpower' | 'material' | 'new-model';

function resolveModuleIngestionMode(moduleId: IngestionModuleKey): 'manual' | 'hybrid' | 'api' {
  const cfg = sharedWorkspaceState?.payload?.ingestionConfig as
    | { globalMode?: string; moduleOverrides?: Record<string, string> }
    | undefined;
  const override = cfg?.moduleOverrides?.[moduleId];
  if (override === 'manual' || override === 'hybrid' || override === 'api') {
    return override;
  }
  if (cfg?.globalMode === 'manual' || cfg?.globalMode === 'hybrid' || cfg?.globalMode === 'api') {
    return cfg.globalMode;
  }
  return 'hybrid';
}

function filterConnectorBatchByModuleModes(batch: SanitizedConnectorBatch): {
  filtered: SanitizedConnectorBatch;
  skippedManualModules: IngestionModuleKey[];
  remainingCount: number;
} {
  const skippedManualModules: IngestionModuleKey[] = [];
  const allowProd = resolveModuleIngestionMode('production') !== 'manual';
  const allowEqm = resolveModuleIngestionMode('eqm') !== 'manual';
  const allowQuality = resolveModuleIngestionMode('quality') !== 'manual';
  const allowMaterial = resolveModuleIngestionMode('material') !== 'manual';
  const allowManpower = resolveModuleIngestionMode('manpower') !== 'manual';

  if (batch.lines.length > 0 && !allowProd) skippedManualModules.push('production');
  if (batch.equipment.length > 0 && !allowEqm) skippedManualModules.push('eqm');
  if (batch.ncrs.length > 0 && !allowQuality) skippedManualModules.push('quality');
  if (batch.materials.length > 0 && !allowMaterial) skippedManualModules.push('material');
  if (batch.manpower && !allowManpower) skippedManualModules.push('manpower');

  const filtered: SanitizedConnectorBatch = {
    vendorId: batch.vendorId,
    lines: allowProd ? batch.lines : [],
    equipment: allowEqm ? batch.equipment : [],
    materials: allowMaterial ? batch.materials : [],
    ncrs: allowQuality ? batch.ncrs : [],
    manpower: allowManpower ? batch.manpower : undefined,
  };
  const remainingCount =
    filtered.lines.length +
    filtered.equipment.length +
    filtered.materials.length +
    filtered.ncrs.length +
    (filtered.manpower ? 1 : 0);

  return { filtered, skippedManualModules, remainingCount };
}

app.post('/api/connectors/:systemId/ingest', (req, res) => {
  const sysId = req.params.systemId;
  const meta = getConnectorMeta(sysId);
  if (!meta) {
    return res.status(404).json({ error: 'Unknown connector system.' });
  }

  const providedKey =
    typeof req.headers['x-connector-key'] === 'string' ? req.headers['x-connector-key'] : '';
  const claims = verifyBearerToken(req);
  const authorizedByAdmin = Boolean(claims && claims.role === 'Central Group Admin');
  const authorizedByKey = providedKey ? verifyConnectorKey(meta, providedKey) : false;

  if (!authorizedByKey && !authorizedByAdmin) {
    if (!isConnectorKeyConfigured(meta) && !isAuthActive()) {
      return res.status(503).json({
        error: `Connector API key for ${meta.label} is not configured. Generate a key in System Settings.`,
      });
    }
    return res.status(401).json({
      error: `Unauthorized: provide a valid X-Connector-Key header for ${meta.label}.`,
    });
  }

  const { batch, error } = sanitizeConnectorBatch(req.body);
  if (!batch || error) {
    return res.status(400).json({ error: error || 'Invalid connector payload.' });
  }
  const { filtered, skippedManualModules, remainingCount } = filterConnectorBatchByModuleModes(batch);
  if (remainingCount === 0) {
    return res.status(409).json({
      error: `Target screen(s) [${skippedManualModules.join(', ')}] are in MANUAL ingestion mode. Switch them to Hybrid or API mode in System Settings to accept automated API data.`,
      skippedManualModules,
    });
  }

  const result = recordAndBroadcastConnectorBatch(meta, 'push', filtered);
  return res.json({
    ok: true,
    system: meta.label,
    vendorId: filtered.vendorId,
    appliedCount: result.appliedCount,
    skippedManualModules,
    timestamp: result.timestamp,
    version: sharedWorkspaceState?.version ?? 0,
  });
});

app.post('/api/connectors/:systemId/pull', async (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can trigger remote ERP pull.' });
    }
  }
  const sysId = req.params.systemId;
  const meta = getConnectorMeta(sysId);
  if (!meta) {
    return res.status(404).json({ error: 'Unknown connector system.' });
  }

  const pullUrl = getConnectorPullUrl(meta);
  if (!pullUrl) {
    return res.status(400).json({
      error: `Pull URL for ${meta.label} is not configured. Use inbound push (/api/connectors/${meta.id}/ingest) for LAN systems behind a firewall.`,
    });
  }
  if (!(await isSafeOutboundUrl(pullUrl))) {
    return res.status(400).json({
      error: `Pull URL for ${meta.label} was blocked because it targets a local/private IP or non-HTTP(S) address.`,
    });
  }

  try {
    const pullKey =
      (meta.envPrefix ? process.env[`${meta.envPrefix}_API_KEY`]?.trim() : undefined) ||
      process.env.LOCAL_CONNECTOR_API_KEY?.trim();
    const pullRes = await fetch(pullUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: pullKey ? { 'X-Connector-Key': pullKey } : undefined,
    });
    if (!pullRes.ok) {
      return res.status(502).json({ error: `${meta.label} endpoint returned HTTP ${pullRes.status}.` });
    }
    const rawJson = await pullRes.json();
    const { batch, error } = sanitizeConnectorBatch(rawJson);
    if (!batch || error) {
      return res.status(422).json({ error: error || 'Pulled payload failed schema validation.' });
    }
    const { filtered, skippedManualModules, remainingCount } = filterConnectorBatchByModuleModes(batch);
    if (remainingCount === 0) {
      return res.status(409).json({
        error: `Target screen(s) [${skippedManualModules.join(', ')}] are in MANUAL ingestion mode. Switch them to Hybrid or API mode in System Settings to accept pulled API data.`,
        skippedManualModules,
      });
    }
    const result = recordAndBroadcastConnectorBatch(meta, 'pull', filtered);
    return res.json({
      ok: true,
      system: meta.label,
      vendorId: filtered.vendorId,
      appliedCount: result.appliedCount,
      skippedManualModules,
      timestamp: result.timestamp,
    });
  } catch (err: unknown) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : `Failed to pull data from ${meta.label} endpoint.`,
    });
  }
});

app.post('/api/connectors/:systemId/simulate-local', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can simulate local API ingestion.' });
    }
  }
  const sysId = req.params.systemId;
  const meta = getConnectorMeta(sysId);
  if (!meta) {
    return res.status(404).json({ error: 'Unknown connector system.' });
  }

  const body = (req.body || {}) as { vendorId?: string };
  const vendorsArr = Array.isArray(sharedWorkspaceState?.payload?.vendors)
    ? (sharedWorkspaceState.payload.vendors as Record<string, unknown>[])
    : [];
  const matchingVendor =
    (typeof body.vendorId === 'string' && body.vendorId.trim().toUpperCase()) ||
    String(
      vendorsArr.find((v) => String(v.integrationSource || '').toLowerCase() === meta.label.toLowerCase())?.id ||
        vendorsArr[0]?.id ||
        (meta.id === 'voms-pro' ? 'KHV' : meta.id === 'etms-pro' ? 'KTECH' : 'DAAL')
    );

  const linesArr = Array.isArray(sharedWorkspaceState?.payload?.lines)
    ? (sharedWorkspaceState.payload.lines as Record<string, unknown>[])
    : [];
  const sampleLine = linesArr.find(
    (l) => String(l.vendorId || '').toUpperCase() === matchingVendor
  );
  const lineCode = String(sampleLine?.lineCode || `${matchingVendor.replace(/[^A-Z0-9]/g, '').slice(0, 5)}-L01`);
  const plannedQty = Number(sampleLine?.plannedQty || 45000);
  const currentActual = Number(sampleLine?.actualQty || Math.round(plannedQty * 0.9));
  const bumpedActual = Math.min(plannedQty, currentActual + 450);

  const { batch } = sanitizeConnectorBatch({
    vendorId: matchingVendor,
    lines: [{ lineCode, actualQty: bumpedActual, plannedQty, status: 'Running' }],
  });
  if (!batch) {
    return res.status(400).json({ error: 'Unable to construct sample batch.' });
  }

  const result = recordAndBroadcastConnectorBatch(meta, 'test', batch);
  return res.json({
    ok: true,
    system: meta.label,
    vendorId: batch.vendorId,
    appliedCount: result.appliedCount,
    timestamp: result.timestamp,
    logEntry: result.logEntry,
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

// ---------- AI MODEL REGISTRY ROUTES ----------
app.get('/api/ai-models', (req, res) => {
  if (isAuthActive() && !verifyBearerToken(req)) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const models = getAllAiModels().map((m) => {
    const base = resolveAiProviderBaseUrl(m);
    return {
      id: m.id,
      label: m.label,
      provider: m.provider,
      modelId: m.modelId,
      secretEnvVar: m.secretEnvVar,
      secretConfigured: Boolean(getAiSecretValue(m.secretEnvVar)),
      baseHost: getSafeHostPreview(base || undefined),
      isBuiltIn: m.isBuiltIn,
    };
  });
  const activeEntry = getAiModelEntry();
  return res.json({
    activeModelId: activeEntry.id,
    models,
    availableSecretVars: ALLOWED_AI_SECRET_VARS.map((name) => ({
      name,
      configured: Boolean(getAiSecretValue(name)),
    })),
  });
});

app.post('/api/ai-models', async (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can add AI models.' });
    }
  }
  const body = (req.body || {}) as {
    label?: string;
    provider?: string;
    modelId?: string;
    secretEnvVar?: string;
    baseUrl?: string;
    setAsDefault?: boolean;
  };
  const label = typeof body.label === 'string' ? body.label.trim().replace(/\s+/g, ' ').slice(0, 50) : '';
  const modelId = typeof body.modelId === 'string' ? body.modelId.trim() : '';
  const allowedProviders: AiProviderType[] = [
    'gemini',
    'openai',
    'anthropic',
    'deepseek',
    'openai-compatible',
  ];
  const provider = allowedProviders.includes(body.provider as AiProviderType)
    ? (body.provider as AiProviderType)
    : 'openai';
  const defaultVarByProvider: Record<AiProviderType, AllowedAiSecretVar> = {
    gemini: 'GEMINI_API_KEY',
    openai: 'OPENAI_API_KEY',
    anthropic: 'ANTHROPIC_API_KEY',
    deepseek: 'DEEPSEEK_API_KEY',
    'openai-compatible': 'CUSTOM_AI_API_KEY',
  };
  const secretEnvVar = ALLOWED_AI_SECRET_VARS.includes(body.secretEnvVar as AllowedAiSecretVar)
    ? (body.secretEnvVar as AllowedAiSecretVar)
    : defaultVarByProvider[provider];

  if (label.length < 2) {
    return res.status(400).json({ error: 'Model display name must be at least 2 characters.' });
  }
  if (!/^[a-zA-Z0-9._:/-]{2,80}$/.test(modelId)) {
    return res.status(400).json({
      error: 'Invalid Model ID (2–80 chars: letters, numbers, ".", "_", "-", ":", "/").',
    });
  }
  if (Object.keys(aiModelsStore.customModels || {}).length >= 30) {
    return res.status(400).json({ error: 'Maximum 30 custom AI models reached.' });
  }

  let cleanBaseUrl: string | undefined;
  const rawBase = typeof body.baseUrl === 'string' ? body.baseUrl.trim() : '';
  if (rawBase) {
    if (!(await isSafeOutboundUrl(rawBase))) {
      return res.status(400).json({
        error: 'Custom AI Base URL must be a public HTTPS/HTTP endpoint (private/local IPs are blocked).',
      });
    }
    cleanBaseUrl = rawBase.replace(/\/+$/, '');
  } else if (provider === 'openai-compatible' && !process.env.CUSTOM_AI_BASE_URL?.trim()) {
    return res.status(400).json({
      error: 'Please enter a public HTTPS Base URL (e.g. https://api.groq.com/openai/v1) for OpenAI-Compatible gateways.',
    });
  }

  const baseSlug = `${provider}-${modelId}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  let id = baseSlug || `ai-${crypto.randomBytes(3).toString('hex')}`;
  if (BUILT_IN_AI_MODELS[id] || aiModelsStore.customModels[id]) {
    id = `${id.slice(0, 28)}-${crypto.randomBytes(2).toString('hex')}`;
  }

  const newEntry: AiModelEntry = {
    id,
    label,
    provider,
    modelId,
    ...(cleanBaseUrl ? { baseUrl: cleanBaseUrl } : {}),
    secretEnvVar,
    isBuiltIn: false,
    createdAt: new Date().toISOString(),
  };

  aiModelsStore.customModels[id] = newEntry;
  if (body.setAsDefault) {
    aiModelsStore.activeModelId = id;
  }
  saveAiModelsStore();
  broadcastSse('ai_models_updated', { action: 'added', id });

  return res.json({
    ok: true,
    model: {
      ...newEntry,
      secretConfigured: Boolean(getAiSecretValue(secretEnvVar)),
      baseHost: getSafeHostPreview(cleanBaseUrl),
    },
  });
});

app.put('/api/ai-models/active', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can change the default AI model.' });
    }
  }
  const { id } = (req.body || {}) as { id?: string };
  if (!id || (!BUILT_IN_AI_MODELS[id] && !aiModelsStore.customModels[id])) {
    return res.status(404).json({ error: 'AI model not found.' });
  }
  aiModelsStore.activeModelId = id;
  saveAiModelsStore();
  broadcastSse('ai_models_updated', { action: 'active_changed', id });
  return res.json({ ok: true, activeModelId: id });
});

app.delete('/api/ai-models/:id', (req, res) => {
  if (isAuthActive()) {
    const claims = verifyBearerToken(req);
    if (!claims || claims.role !== 'Central Group Admin') {
      return res.status(403).json({ error: 'Only Central Group Admin can remove AI models.' });
    }
  }
  const { id } = req.params;
  if (BUILT_IN_AI_MODELS[id]) {
    return res.status(400).json({ error: 'Built-in Gemini core models cannot be deleted.' });
  }
  if (!aiModelsStore.customModels[id]) {
    return res.status(404).json({ error: 'Custom AI model not found.' });
  }
  delete aiModelsStore.customModels[id];
  if (aiModelsStore.activeModelId === id) {
    aiModelsStore.activeModelId = 'gemini-4-hydrogen';
  }
  saveAiModelsStore();
  broadcastSse('ai_models_updated', { action: 'removed', id });
  return res.json({ ok: true, activeModelId: aiModelsStore.activeModelId });
});

// ---------- MULTI-MODEL LIVE AI EXECUTIVE ADVISOR ----------
app.post('/api/ai-advisor', async (req, res) => {
  if (isAuthActive() && !verifyBearerToken(req)) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const { prompt, focusVendor, operationalSnapshot, language, modelRecordId } = req.body as {
      prompt?: string;
      focusVendor?: string;
      operationalSnapshot?: unknown;
      language?: 'vi' | 'ko';
      modelRecordId?: string;
    };

    const outputLang = language === 'ko' ? 'Korean (한국어)' : 'Vietnamese';

    const userQuery =
      prompt?.trim() ||
      `Analyze cross-vendor manufacturing risks, equipment-to-output correlations, manpower gaps, and New Model deadlines for ${
        focusVendor && focusVendor !== 'ALL' ? focusVendor : 'all vendors'
      }.`;

    const promptText = `Operational Snapshot (manufacturing vendors):\n${JSON.stringify(
      operationalSnapshot ?? {},
      null,
      2
    )}\n\nExecutive Question / Analysis Request:\n${userQuery}\n\nReturn a JSON object with exact keys: title, capabilityTag, affectedVendor, department, riskLevel ("Cao"|"Trung bình"|"Thấp"), verifiedFacts (string[]), supportingData (string), predictionOrHypothesis (string), recommendedAction (string), responsiblePerson (string), deadline (string).`;

    const { parsed, entry } = await invokeAiModelJson({
      modelRecordId,
      systemInstruction: `You are the AI Executive Advisor for VENDOR 360° – VENDOR DAILY (monitoring manufacturing vendors). Respond in ${outputLang} with concise, factual manufacturing operations terminology. Strictly separate verified facts from predictions/hypotheses, never fabricate unverified metrics outside the provided snapshot, and emphasize that human approval is required before executing any operational action.`,
      prompt: promptText,
      geminiSchema: {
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
    });

    return res.json({
      insight: parsed,
      modelUsed: {
        id: entry.id,
        label: entry.label,
        provider: entry.provider,
        modelId: entry.modelId,
      },
    });
  } catch (err: unknown) {
    if (err instanceof AiGatewayError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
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
