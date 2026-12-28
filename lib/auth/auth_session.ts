/*
For an explanation on sessions: https://auth.pilcrowonpaper.com/sessions
For an in-depth explanation on sessions: https://auth.pilcrowonpaper.com/auth-sessions
Watch out for CSRF vulnerabilities: https://auth.pilcrowonpaper.com/csrf

The auth session will be valid for 10 days.
If the token is validated during that period, the expiration is extended.

The session model with have 5 properties:
- ID
- User ID
- Secret hash (binary data)
- Token last verified at timestamp
- Created at timestamp

For, SQLite, your database may look like this:

    CREATE TABLE user (
        id TEXT NOT NULL PRIMARY KEY
    ) STRICT;

    CREATE TABLE auth_session (
        id TEXT NOT NULL PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES user(id),
        secret_hash BLOB NOT NULL, -- blob is a SQLite data type for raw binary
        token_last_verified_at INTEGER NOT NULL, -- unix time (seconds)
        created_at INTEGER NOT NULL -- unix time (seconds)
    ) STRICT;

CSRF PROTECTION MUST BE IMPLEMENTED IF THE SESSION TOKEN IS STORED IN A COOKIE.
Frameworks like SvelteKit and Astro have CSRF protection enabled by default.
A simple method is to check the Sec-Fetch-Site request header on non-GET requests.

	if (request.method !== "GET" && request.method !== "HEAD") {
		const secFetchSiteHeader = request.headers.get("Sec-Fetch-Site");
	    if (secFetchSiteHeader === null) {
		    return new Response(null, { status: 403 });
	    }
	    if (secFetchSiteHeader !== "same-origin") {
            return new Response(null, { status: 403 });
	    }
	}

Uint8Array.toBase64() are supported on Node.js 25, the latest version of Deno, and the latest version of Deno.

This file is licensed under the Zero-Clause BSD license (see ./LICENSE).
You're free to use, copy, modify, and distribute it without any attribution.
*/

import { generateRandomId } from "../utils";
import {
  addAuthSessionToDatabase,
  getAuthSessionFromDatabase,
  updateAuthSessionInDatabase,
} from "./auth_db_adapter";

export type AuthSession = {
  id: string;
  userId: string;
  secretHash: Uint8Array<ArrayBufferLike>;
  expiresAt: Date;
};

const NUMBER_OF_SECONDS_IN_AN_HOUR = 3600;
export const AUTH_SESSION_EXPIRED_AT_IN_SECONDS = 60 * 60 * 24 * 10; // 10 days
export const AUTH_SESSION_COOKIE_NAME = "quests_session_cookie";

// Create a new session after the user signs in.
// Store the session token in a cookie with the following attributes:
// - Path: /
// - Expires: authSessionExpiresInSeconds (or whatever you've set the expiration to in seconds)
// - Secure (if your website uses HTTPS)
// - HttpOnly
// - Same-Site: Lax
export const createAuthSession = async (
  userId: string,
): Promise<AuthSessionAndAuthSessionToken> => {
  const now = new Date();

  const id = generateRandomId();

  // Generate 32 random bytes.
  // Always use a cryptographically-secure random source.
  const secret = new Uint8Array(32);
  crypto.getRandomValues(secret);

  // It's important to use a cryptographically-secure random source.
  const secretHashBuffer = await crypto.subtle.digest("SHA-256", secret);
  const secretHash = new Uint8Array(secretHashBuffer);

  const token = id + "." + Buffer.from(secret).toString("base64");

  const authSession: AuthSession = {
    id,
    userId: userId,
    secretHash,
    expiresAt: new Date(
      now.getTime() + AUTH_SESSION_EXPIRED_AT_IN_SECONDS * 1000,
    ),
  };

  await addAuthSessionToDatabase(authSession);

  const authSessionAndAuthSessionToken: AuthSessionAndAuthSessionToken = {
    authSession,
    authSessionToken: token,
  };

  return authSessionAndAuthSessionToken;
};

type AuthSessionAndAuthSessionToken = {
  authSession: AuthSession;
  authSessionToken: string;
};

// Read the session token cookie from the request and validate it.
// If the validation is successful, set a new session cookie (override the existing one)
// to extend the cookie expiration.
export const validateAuthSessionToken = async (
  authSessionToken: string,
): Promise<AuthSession | null> => {
  const now = new Date();

  const tokenParts = authSessionToken.split(".");
  if (tokenParts.length !== 2) {
    return null;
  }
  const authSessionId = tokenParts[0];
  const encodedAuthSessionSecret = tokenParts[1];

  let authSessionSecret: Uint8Array<ArrayBufferLike>;
  try {
    authSessionSecret = Uint8Array.from(
      Buffer.from(encodedAuthSessionSecret, "base64"),
    );
  } catch (e) {
    console.error(e);
    return null;
  }

  // Replace this with your own database query.
  const authSession = await getAuthSessionFromDatabase(authSessionId);

  // If the record doesn't exist in the database, the ID is invalid.
  if (authSession === null) {
    return null;
  }

  // Check for expiration.
  if (now.getTime() >= authSession.expiresAt.getTime()) {
    return null;
  }

  const authSessionSecretHashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new Uint8Array(authSessionSecret).slice().buffer,
  );
  const authSessionSecretHash = new Uint8Array(authSessionSecretHashBuffer);
  // Prevent any possibility of a timing attack by using a constant-time comparison.
  const secretCorrect = constantTimeEqual(
    authSessionSecretHash,
    authSession.secretHash,
  );
  if (!secretCorrect) {
    return null;
  }

  // If at least an hour past since last token verification, update the token last verified at timestamp.
  // This pushes back the expiration.
  if (
    now.getTime() -
      (authSession.expiresAt.getTime() -
        AUTH_SESSION_EXPIRED_AT_IN_SECONDS * 1000) >=
    NUMBER_OF_SECONDS_IN_AN_HOUR * 1000
  ) {
    authSession.expiresAt = new Date(
      now.getTime() + AUTH_SESSION_EXPIRED_AT_IN_SECONDS * 1000,
    );

    // Replace this with your own database query.
    await updateAuthSessionInDatabase(authSession);
  }

  return authSession;
};

function constantTimeEqual(
  a: Uint8Array<ArrayBufferLike>,
  b: Uint8Array<ArrayBufferLike>,
): boolean {
  if (a.byteLength !== b.byteLength) {
    return false;
  }
  let c = 0;
  for (let i = 0; i < a.byteLength; i++) {
    c |= a[i] ^ b[i];
  }
  return c === 0;
}
