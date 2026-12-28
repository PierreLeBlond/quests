import { db } from "@/prisma/db";
import { AuthSession } from "./auth_session";

export const addAuthSessionToDatabase = async (authSession: AuthSession) => {
  await db.orm.public.Session.create({
    id: authSession.id,
    userId: authSession.userId,
    secretHash: authSession.secretHash,
    expiresAt: authSession.expiresAt,
  });
};

export const getAuthSessionFromDatabase = async (
  authSessionId: string,
): Promise<AuthSession | null> => {
  const session = await db.orm.public.Session.where({
    id: authSessionId,
  }).first();
  return session;
};

export const updateAuthSessionInDatabase = async (authSession: AuthSession) => {
  await db.orm.public.Session.where({
    id: authSession.id,
  }).updateFirst({
    expiresAt: authSession.expiresAt,
  });
};
