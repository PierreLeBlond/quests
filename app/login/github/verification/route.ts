import * as context from "next/headers";
import { generateRandomId } from "@/lib/utils";
import {
  AUTH_SESSION_COOKIE_NAME,
  createAuthSession,
} from "@/lib/auth/auth_session";
import { db } from "@/prisma/db";

interface GithubUser {
  id: string;
  login: string;
}

export const GET = async (request: Request) => {
  console.log("trying verification...");

  const { searchParams } = new URL(request.url);
  const state = searchParams.get("state");
  const code = searchParams.get("code");
  const cookies = await context.cookies();
  const storedState = cookies.get("github_oauth_state")?.value;

  if (!storedState || !state || storedState !== state || !code) {
    console.log(`Github OAuth url invalide: ${storedState}, ${state}, ${code}`);
    throw new Error("Github OAuth url invalide");
  }

  try {
    // const tokens = await githubAuth.validateAuthorizationCode(code);
    // Get the token from github using code
    // Create an application/x-www-form-urlencoded request body.
    const accessTokenRequestBody = new URLSearchParams();
    //accessTokenRequestBody.set("grant_type", "authorization_code");
    accessTokenRequestBody.set("code", code);

    // Must be the same as the redirect_uri parameter value in the authorization request.
    // Must be omitted if it wasn't include in the authorization request.
    accessTokenRequestBody.set(
      "redirect_uri",
      `${process.env.NEXT_PUBLIC_BASE_URL}${process.env.NEXT_PUBLIC_BASE_PATH}/login/github/verification`,
    );

    // See comment on Authorization header.
    // Client secret is optional if you didn't get one when you registered the OAuth client.
    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      console.error("Missing github client id or secret");
      throw new Error("Missing github client id or secret");
    }
    accessTokenRequestBody.set("client_id", process.env.GITHUB_CLIENT_ID);
    accessTokenRequestBody.set(
      "client_secret",
      process.env.GITHUB_CLIENT_SECRET,
    );

    accessTokenRequestBody.set("accept", "application/json");

    console.log("trying to fetch token...");

    const githubTokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        body: accessTokenRequestBody,
        headers: {
          Accept: "application/json",
        },
      },
    );

    const tokenData = await githubTokenResponse.json();

    console.log(
      `Here's you'r token : ${tokenData.access_token}, please revoke it immediatly`,
    );

    const githubUserResponse = await fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });
    const githubUser: GithubUser = await githubUserResponse.json();

    const existingUser = await db.orm.public.User.where({
      github_username: githubUser.login,
    }).first();

    if (existingUser) {
      const { authSessionToken } = await createAuthSession(existingUser.id);
      cookies.set(AUTH_SESSION_COOKIE_NAME, authSessionToken);
      return new Response(null, {
        status: 302,
        headers: {
          Location: `${process.env.NEXT_PUBLIC_BASE_URL}${process.env.NEXT_PUBLIC_BASE_PATH}`,
        },
      });
    }

    const userId = generateRandomId();

    console.log(userId);

    await db.orm.public.User.create({
      id: userId,
      github_username: githubUser.login,
    });

    const { authSessionToken } = await createAuthSession(userId);
    cookies.set(AUTH_SESSION_COOKIE_NAME, authSessionToken);

    console.log("done.");

    return new Response(null, {
      status: 302,
      headers: {
        Location: `${process.env.NEXT_PUBLIC_BASE_URL}${process.env.NEXT_PUBLIC_BASE_PATH}`,
      },
    });
  } catch (e) {
    console.error(e);
    return new Response(null, {
      status: 500,
    });
  }
};
