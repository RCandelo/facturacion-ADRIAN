import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

const keyLength = 64;
const saltLength = 16;
const scryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function deriveKey(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scryptCallback(password, salt, keyLength, scryptOptions, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function hashPassword(password: string) {
  if (password.length < 12 || password.length > 200) {
    throw new Error("La contraseña debe tener entre 12 y 200 caracteres.");
  }
  const salt = randomBytes(saltLength);
  const key = await deriveKey(password, salt);
  return `scrypt$${scryptOptions.N}$${scryptOptions.r}$${scryptOptions.p}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password: string, encodedHash: string) {
  const [algorithm, cost, blockSize, parallelization, encodedSalt, encodedKey, extra] = encodedHash.split("$");
  if (
    algorithm !== "scrypt"
    || cost !== String(scryptOptions.N)
    || blockSize !== String(scryptOptions.r)
    || parallelization !== String(scryptOptions.p)
    || !encodedSalt
    || !encodedKey
    || extra !== undefined
  ) {
    return false;
  }

  const salt = Buffer.from(encodedSalt, "base64url");
  const expectedKey = Buffer.from(encodedKey, "base64url");
  if (salt.length !== saltLength || expectedKey.length !== keyLength) return false;

  const actualKey = await deriveKey(password, salt);
  return timingSafeEqual(actualKey, expectedKey);
}

export const dummyPasswordHash = `scrypt$${scryptOptions.N}$${scryptOptions.r}$${scryptOptions.p}$${Buffer.alloc(saltLength).toString("base64url")}$${Buffer.alloc(keyLength).toString("base64url")}`;
