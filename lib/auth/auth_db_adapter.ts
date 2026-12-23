import { AuthSession } from "./auth_session";
import prisma from "@/prisma/prisma";

export const addAuthSessionToDatabase = async (authSession: AuthSession) => {
  await prisma.session.create({
    data: {
      id: authSession.id,
      userId: authSession.userId,
      secretHash: authSession.secretHash,
      expiresAt: authSession.expiresAt,
    },
  });
};

export const getAuthSessionFromDatabase = async (authSessionId: string) => {
  const session = await prisma.session.findUnique({
    where: {
      id: authSessionId,
    },
  });
  return session;
};

export const updateAuthSessionInDatabase = async (authSession: AuthSession) => {
  await prisma.session.update({
    where: {
      id: authSession.id,
    },
    data: {
      expiresAt: authSession.expiresAt,
    },
  });
};
