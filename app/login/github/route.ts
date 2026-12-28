import * as context from "next/headers";

export const GET = async () => {
  try {
    // Generate 32 random bytes and encode it into a string with hex encoding (64-character string).
    const nonceSource = new Uint8Array(32);
    crypto.getRandomValues(nonceSource);
    const nonce = Buffer.from(nonceSource).toString("hex");

    // Use the authorization server's authorization endpoint.
    const authorizationURL = new URL(
      "https://github.com/login/oauth/authorize",
    );

    authorizationURL.searchParams.set("response_type", "code");
    if (!process.env.GITHUB_CLIENT_ID) {
      throw new Error("Missing github client id");
    }
    authorizationURL.searchParams.set(
      "client_id",
      process.env.GITHUB_CLIENT_ID,
    );

    // Set it to the URL that handles the callback.
    // Optional if you set the redirect URI when registering your OAuth client.
    authorizationURL.searchParams.set(
      "redirect_uri",
      `${process.env.NEXT_PUBLIC_BASE_URL}${process.env.NEXT_PUBLIC_BASE_PATH}/login/github/verification`,
    );

    authorizationURL.searchParams.set("state", nonce);

    // Space delimitated-list.
    //authorizationURL.searchParams.set("scope", "openid email");

    // store state
    const cookies = await context.cookies();
    cookies.set("github_oauth_state", nonce, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 60 * 60,
    });

    return new Response(null, {
      status: 307,
      headers: {
        Location: authorizationURL.toString(),
      },
    });
  } catch (e) {
    console.error(e);
    return new Response(null, {
      status: 500,
    });
  }
};
