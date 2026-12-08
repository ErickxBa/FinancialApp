import {
  quickPinSchema,
  storedPinRecordSchema,
} from "@backend/schemas/auth.schema";
import type { StoredPinRecord } from "@shared/types";

const PBKDF2_ITERATIONS = 100_000;
const PIN_STORAGE_PREFIX = "financialapp_quick_pin_v1_";
const UNLOCK_SESSION_PREFIX = "financialapp_pin_unlocked_v1_";

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const normalized = hex.trim();
  if (normalized.length % 2 !== 0) {
    throw new Error("Formato hexadecimal inválido.");
  }
  const result = new Uint8Array(normalized.length / 2);
  for (let i = 0; i < normalized.length; i += 2) {
    result[i / 2] = Number.parseInt(normalized.slice(i, i + 2), 16);
  }
  return result;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isValidPinFormat(pin: string): boolean {
  return quickPinSchema.safeParse(pin).success;
}

export function generatePinSalt(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

function fallbackIteratedHash(
  pin: string,
  saltHex: string,
  userId: string
): string {
  const input = `${saltHex}:${userId}:${pin}`;
  const state = new Uint32Array(8);
  state[0] = 0x6a09e667;
  state[1] = 0xbb67ae85;
  state[2] = 0x3c6ef372;
  state[3] = 0xa54ff53a;
  state[4] = 0x510e527f;
  state[5] = 0x9b05688c;
  state[6] = 0x1f83d9ab;
  state[7] = 0x5be0cd19;

  for (let round = 0; round < 2048; round++) {
    for (let i = 0; i < input.length; i++) {
      const idx = (i + round) & 7;
      const code = input.charCodeAt(i);
      state[idx] = Math.imul(state[idx] ^ code ^ (round + 1), 0x01000193) >>> 0;
      state[(idx + 1) & 7] =
        (state[(idx + 1) & 7] + ((state[idx] << 7) | (state[idx] >>> 25))) >>> 0;
    }
  }

  return Array.from(state)
    .map((word) => word.toString(16).padStart(8, "0"))
    .join("");
}

export async function hashQuickPin(
  pin: string,
  saltHex: string,
  userId: string
): Promise<string> {
  if (!isValidPinFormat(pin)) {
    throw new Error("El PIN debe tener exactamente 4 dígitos numéricos.");
  }
  if (!userId.trim()) {
    throw new Error("El identificador de usuario es obligatorio.");
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    return fallbackIteratedHash(pin, saltHex, userId);
  }

  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    "raw",
    encoder.encode(`${userId}:${pin}`),
    { name: "PBKDF2" },
    false,
    ["deriveBits"]
  );

  const saltBytes = hexToBytes(saltHex);
  const derivedBits = await subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

export async function createPinRecord(
  pin: string,
  userId: string
): Promise<StoredPinRecord> {
  const salt = generatePinSalt();
  const hash = await hashQuickPin(pin, salt, userId);
  return {
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };
}

export async function verifyQuickPin(
  pin: string,
  record: StoredPinRecord,
  userId: string
): Promise<boolean> {
  if (!isValidPinFormat(pin)) {
    return false;
  }
  const computedHash = await hashQuickPin(pin, record.salt, userId);
  return constantTimeEqual(computedHash, record.hash);
}

export function savePinRecord(userId: string, record: StoredPinRecord): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(
    `${PIN_STORAGE_PREFIX}${userId}`,
    JSON.stringify(record)
  );
}

export function getPinRecord(userId: string): StoredPinRecord | null {
  if (typeof window === "undefined") {
    return null;
  }
  const raw = window.localStorage.getItem(`${PIN_STORAGE_PREFIX}${userId}`);
  if (!raw) {
    return null;
  }
  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = storedPinRecordSchema.safeParse(parsedJson);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

export function clearPinRecord(userId: string): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(`${PIN_STORAGE_PREFIX}${userId}`);
  window.sessionStorage.removeItem(`${UNLOCK_SESSION_PREFIX}${userId}`);
}

export function isSessionUnlocked(userId: string): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return (
    window.sessionStorage.getItem(`${UNLOCK_SESSION_PREFIX}${userId}`) === "1"
  );
}

export function setSessionUnlocked(userId: string, unlocked: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  if (unlocked) {
    window.sessionStorage.setItem(`${UNLOCK_SESSION_PREFIX}${userId}`, "1");
  } else {
    window.sessionStorage.removeItem(`${UNLOCK_SESSION_PREFIX}${userId}`);
  }
}
