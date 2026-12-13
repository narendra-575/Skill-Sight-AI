import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { MongoClient, type Db } from 'mongodb';

const MAX_RECORDS_PER_USER = Math.max(5, Number(process.env.MAX_RECORDS_PER_USER) || 25);
const FALLBACK_DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), 'skillsight-fallback-db.json')
  : path.resolve(process.cwd(), 'server/.local-fallback-db.json');

export interface StoredUserRecord {
  uid: string;
  name: string;
  email: string;
  passwordHash: string;
  educationLevel: string;
  interests: string[];
  role: 'student' | 'admin';
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoredProfileRecord {
  uid: string;
  ageGroup: string;
  classOrYear: string;
  branch: string;
  country: string;
  minorConsentAccepted: boolean;
  guardianEmail?: string;
  bio?: string;
  openToTeamMatch?: boolean;
  lookingFor?: string;
  updatedAt: string;
}

interface FallbackStore {
  users: StoredUserRecord[];
  studentProfiles: StoredProfileRecord[];
  assessmentAttempts: Array<Record<string, unknown> & { id: string; studentId: string; completedAt: string }>;
  challengeSubmissions: Array<Record<string, unknown> & { id: string; studentId: string; updatedAt: string }>;
  projects: Array<Record<string, unknown> & { id: string; studentId: string; updatedAt: string }>;
  skillProfiles: Array<Record<string, unknown> & { studentId: string; updatedAt: string }>;
  learningRoadmaps: Array<Record<string, unknown> & { studentId: string; updatedAt: string }>;
}

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let mongoAttempted = false;
let mongoConnected = false;

function readFallback(): FallbackStore {
  try {
    if (fs.existsSync(FALLBACK_DB_PATH)) {
      return JSON.parse(fs.readFileSync(FALLBACK_DB_PATH, 'utf-8')) as FallbackStore;
    }
  } catch {
    // ignore corrupt fallback and reinitialize
  }
  return {
    users: [],
    studentProfiles: [],
    assessmentAttempts: [],
    challengeSubmissions: [],
    projects: [],
    skillProfiles: [],
    learningRoadmaps: [],
  };
}

function writeFallback(store: FallbackStore): void {
  fs.mkdirSync(path.dirname(FALLBACK_DB_PATH), { recursive: true });
  fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

export async function initMongo(): Promise<{ connected: boolean; mode: 'mongodb' | 'local-fallback' }> {
  if (mongoAttempted) {
    return { connected: mongoConnected, mode: mongoConnected ? 'mongodb' : 'local-fallback' };
  }
  mongoAttempted = true;

  const uri = process.env.MONGODB_URI || (!process.env.VERCEL ? 'mongodb://127.0.0.1:27017/skillsight' : '');
  if (!uri) {
    mongoConnected = false;
    mongoDb = null;
    return { connected: false, mode: 'local-fallback' };
  }
  try {
    mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 3000 });
    await mongoClient.connect();
    mongoDb = mongoClient.db();
    await mongoDb.collection('users').createIndex({ email: 1 }, { unique: true });
    await mongoDb.collection('users').createIndex({ uid: 1 }, { unique: true });
    await mongoDb.collection('studentProfiles').createIndex({ uid: 1 }, { unique: true });
    await mongoDb.collection('assessmentAttempts').createIndex({ studentId: 1, completedAt: -1 });
    await mongoDb.collection('challengeSubmissions').createIndex({ studentId: 1, updatedAt: -1 });
    await mongoDb.collection('projects').createIndex({ studentId: 1, updatedAt: -1 });
    await mongoDb.collection('skillProfiles').createIndex({ studentId: 1 }, { unique: true });
    await mongoDb.collection('learningRoadmaps').createIndex({ studentId: 1 }, { unique: true });
    mongoConnected = true;
    console.log('Connected to MongoDB with bounded per-user storage limit:', MAX_RECORDS_PER_USER);
  } catch (err) {
    mongoConnected = false;
    mongoDb = null;
    console.warn(
      'MongoDB unavailable, using bounded local fallback store until MONGODB_URI is reachable:',
      err instanceof Error ? err.message : String(err)
    );
  }
  return { connected: mongoConnected, mode: mongoConnected ? 'mongodb' : 'local-fallback' };
}

export function getStorageStatus() {
  return {
    mongoConnected,
    mode: mongoConnected ? 'mongodb' : 'local-fallback',
    maxRecordsPerUser: MAX_RECORDS_PER_USER,
  };
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export async function findUserByEmail(email: string): Promise<StoredUserRecord | null> {
  await initMongo();
  const normalized = email.trim().toLowerCase();
  if (mongoDb) {
    return (await mongoDb.collection<StoredUserRecord>('users').findOne({ email: normalized })) || null;
  }
  const store = readFallback();
  return store.users.find((u) => u.email === normalized) || null;
}

export async function findUserByUid(uid: string): Promise<StoredUserRecord | null> {
  await initMongo();
  if (mongoDb) {
    return (await mongoDb.collection<StoredUserRecord>('users').findOne({ uid })) || null;
  }
  const store = readFallback();
  return store.users.find((u) => u.uid === uid) || null;
}

export async function createUserWithProfile(
  user: StoredUserRecord,
  profile: StoredProfileRecord
): Promise<void> {
  await initMongo();
  if (mongoDb) {
    await mongoDb.collection<StoredUserRecord>('users').insertOne(user);
    await mongoDb.collection<StoredProfileRecord>('studentProfiles').updateOne(
      { uid: profile.uid },
      { $set: profile },
      { upsert: true }
    );
    return;
  }
  const store = readFallback();
  store.users.push(user);
  store.studentProfiles = store.studentProfiles.filter((p) => p.uid !== profile.uid);
  store.studentProfiles.push(profile);
  writeFallback(store);
}

export async function updateUserAndProfile(
  uid: string,
  userPatch: Partial<StoredUserRecord>,
  profile: StoredProfileRecord
): Promise<void> {
  await initMongo();
  if (mongoDb) {
    await mongoDb.collection<StoredUserRecord>('users').updateOne({ uid }, { $set: userPatch });
    await mongoDb.collection<StoredProfileRecord>('studentProfiles').updateOne(
      { uid },
      { $set: profile },
      { upsert: true }
    );
    return;
  }
  const store = readFallback();
  store.users = store.users.map((u) => (u.uid === uid ? { ...u, ...userPatch } : u));
  store.studentProfiles = store.studentProfiles.filter((p) => p.uid !== uid);
  store.studentProfiles.push(profile);
  writeFallback(store);
}

async function trimMongoCollection(collectionName: string, studentId: string, sortField: string) {
  if (!mongoDb) return;
  const col = mongoDb.collection(collectionName);
  const excess = await col
    .find({ studentId })
    .sort({ [sortField]: -1 })
    .skip(MAX_RECORDS_PER_USER)
    .project({ _id: 1 })
    .toArray();
  if (excess.length > 0) {
    await col.deleteMany({ _id: { $in: excess.map((d) => d._id) } });
  }
}

export async function getUserWorkspaceData(uid: string) {
  await initMongo();
  if (mongoDb) {
    const [user, studentProfile, attempts, challengeSubmissions, projects, skillProfile, roadmap] =
      await Promise.all([
        mongoDb.collection<StoredUserRecord>('users').findOne({ uid }, { projection: { passwordHash: 0, _id: 0 } }),
        mongoDb.collection<StoredProfileRecord>('studentProfiles').findOne({ uid }, { projection: { _id: 0 } }),
        mongoDb
          .collection('assessmentAttempts')
          .find({ studentId: uid }, { projection: { _id: 0 } })
          .sort({ completedAt: -1 })
          .limit(MAX_RECORDS_PER_USER)
          .toArray(),
        mongoDb
          .collection('challengeSubmissions')
          .find({ studentId: uid }, { projection: { _id: 0 } })
          .sort({ updatedAt: -1 })
          .limit(MAX_RECORDS_PER_USER)
          .toArray(),
        mongoDb
          .collection('projects')
          .find({ studentId: uid }, { projection: { _id: 0 } })
          .sort({ updatedAt: -1 })
          .limit(MAX_RECORDS_PER_USER)
          .toArray(),
        mongoDb.collection('skillProfiles').findOne({ studentId: uid }, { projection: { _id: 0 } }),
        mongoDb.collection('learningRoadmaps').findOne({ studentId: uid }, { projection: { _id: 0 } }),
      ]);
    return { user, studentProfile, attempts, challengeSubmissions, projects, skillProfile, roadmap };
  }

  const store = readFallback();
  const userRaw = store.users.find((u) => u.uid === uid) || null;
  const user = userRaw
    ? (({ passwordHash: _ignored, ...rest }) => rest)(userRaw)
    : null;
  return {
    user,
    studentProfile: store.studentProfiles.find((p) => p.uid === uid) || null,
    attempts: store.assessmentAttempts
      .filter((a) => a.studentId === uid)
      .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))
      .slice(0, MAX_RECORDS_PER_USER),
    challengeSubmissions: store.challengeSubmissions
      .filter((s) => s.studentId === uid)
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
      .slice(0, MAX_RECORDS_PER_USER),
    projects: store.projects
      .filter((p) => p.studentId === uid)
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
      .slice(0, MAX_RECORDS_PER_USER),
    skillProfile: store.skillProfiles.find((sp) => sp.studentId === uid) || null,
    roadmap: store.learningRoadmaps.find((rm) => rm.studentId === uid) || null,
  };
}

export async function saveBoundedRecord(
  kind: 'assessmentAttempts' | 'challengeSubmissions' | 'projects',
  record: Record<string, unknown> & { id: string; studentId: string }
): Promise<void> {
  await initMongo();
  const sortField = kind === 'assessmentAttempts' ? 'completedAt' : 'updatedAt';
  if (mongoDb) {
    await mongoDb.collection(kind).updateOne(
      { id: record.id, studentId: record.studentId },
      { $set: record },
      { upsert: true }
    );
    await trimMongoCollection(kind, record.studentId, sortField);
    return;
  }

  const store = readFallback();
  const list = store[kind] as Array<Record<string, unknown> & { id: string; studentId: string }>;
  const filtered = list.filter((item) => !(item.id === record.id && item.studentId === record.studentId));
  filtered.unshift(record);

  // Enforce per-user bounded storage
  const userRecords = filtered
    .filter((item) => item.studentId === record.studentId)
    .sort((a, b) => String(b[sortField] || '').localeCompare(String(a[sortField] || '')))
    .slice(0, MAX_RECORDS_PER_USER);
  const otherRecords = filtered.filter((item) => item.studentId !== record.studentId);
  (store[kind] as unknown[]) = [...userRecords, ...otherRecords];
  writeFallback(store);
}

export async function upsertSingletonDoc(
  kind: 'skillProfiles' | 'learningRoadmaps',
  studentId: string,
  docData: Record<string, unknown>
): Promise<void> {
  await initMongo();
  if (mongoDb) {
    await mongoDb.collection(kind).updateOne({ studentId }, { $set: docData }, { upsert: true });
    return;
  }
  const store = readFallback();
  const list = store[kind] as Array<Record<string, unknown> & { studentId: string }>;
  const others = list.filter((item) => item.studentId !== studentId);
  (store[kind] as unknown[]) = [...others, { ...docData, studentId }];
  writeFallback(store);
}
