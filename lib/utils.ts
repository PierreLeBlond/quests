import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Returns a random alphanumeric string with 80 bits of entropy.
export function generateRandomId(): string {
  // Human readable alphabet (a-z, 0-9 without l, o, 0, 1 to avoid confusion).
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";

  // Generate 16 random bytes.
  // We're only going to use 5 bits per byte so the total entropy will be 128 * 5 / 8 = 80 bits.
  const bytes = new Uint8Array(16);

  // It's important to use a cryptographically-secure random source.
  crypto.getRandomValues(bytes);

  let id = "";
  for (let i = 0; i < bytes.length; i++) {
    // >> 3 "removes" the right-most 3 bits of the byte, leaving us with 5 bits (0-31).
    id += alphabet[bytes[i] >> 3];
  }
  return id;
}
