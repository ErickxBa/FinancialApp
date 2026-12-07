import {
  clearPinRecord,
  createPinRecord,
  getPinRecord,
  hashQuickPin,
  isSessionUnlocked,
  isValidPinFormat,
  savePinRecord,
  setSessionUnlocked,
  verifyQuickPin,
} from "@/features/auth/services/pinCrypto";

describe("Quick PIN cryptographic helpers", () => {
  const userId = "user-1234-abcd";

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("validates 4-digit PIN formats strictly", () => {
    expect(isValidPinFormat("0429")).toBe(true);
    expect(isValidPinFormat("1234")).toBe(true);
    expect(isValidPinFormat("123")).toBe(false);
    expect(isValidPinFormat("12345")).toBe(false);
    expect(isValidPinFormat("12a4")).toBe(false);
    expect(isValidPinFormat("")).toBe(false);
  });

  it("creates salted PBKDF2 hash records and verifies matching PINs", async () => {
    const record = await createPinRecord("2580", userId);

    expect(record.salt.length).toBe(32);
    expect(record.hash.length).toBe(64);
    expect(record.hash).not.toContain("2580");

    await expect(verifyQuickPin("2580", record, userId)).resolves.toBe(true);
    await expect(verifyQuickPin("0000", record, userId)).resolves.toBe(false);
    await expect(verifyQuickPin("2580", record, "other-user")).resolves.toBe(
      false
    );
    await expect(verifyQuickPin("abcd", record, userId)).resolves.toBe(false);
  });

  it("produces distinct hashes for identical PINs with different salts", async () => {
    const hashA = await hashQuickPin(
      "4321",
      "00112233445566778899aabbccddeeff",
      userId
    );
    const hashB = await hashQuickPin(
      "4321",
      "ffeeddccbbaa99887766554433221100",
      userId
    );
    expect(hashA).not.toBe(hashB);
  });

  it("persists and clears PIN records and session unlock flags", async () => {
    const record = await createPinRecord("9012", userId);
    savePinRecord(userId, record);

    expect(getPinRecord(userId)).toEqual(record);
    expect(isSessionUnlocked(userId)).toBe(false);

    setSessionUnlocked(userId, true);
    expect(isSessionUnlocked(userId)).toBe(true);

    clearPinRecord(userId);
    expect(getPinRecord(userId)).toBeNull();
    expect(isSessionUnlocked(userId)).toBe(false);
  });
});
