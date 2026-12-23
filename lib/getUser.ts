import * as context from "next/headers";
import {
  AUTH_SESSION_COOKIE_NAME,
  validateAuthSessionToken,
} from "./auth/auth_session";
import prisma from "@/prisma/prisma";

export const getUser = async () => {
  const cookies = await context.cookies();
  const sessionToken = cookies.get(AUTH_SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return null;
  }

  const { userId } = sessionToken
    ? ((await validateAuthSessionToken(sessionToken)) ?? { userId: null })
    : { userId: null };

  return userId
    ? await prisma.user.findUnique({
        where: {
          id: userId,
        },
      })
    : null;
};
