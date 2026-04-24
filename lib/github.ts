type GitHubProfile = {
  avatarUrl: string;
  email: string;
  login: string;
  name: string;
};
type GitHubUserResponse = {
  avatar_url: string;
  login: string;
  name: string | null;
};
type GitHubEmailResponse = Array<{
  email: string;
  primary: boolean;
  verified: boolean;
}>;



function getRequiredEnv(name: "GITHUB_CLIENT_ID" | "GITHUB_CLIENT_SECRET" | "GITHUB_REDIRECT_URI") {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export function hasGitHubEnv() {
  return Boolean(
    process.env.GITHUB_CLIENT_ID &&
      process.env.GITHUB_CLIENT_SECRET &&
      process.env.GITHUB_REDIRECT_URI,
  );
}
export async function exchangeCodeForUser(code: string): Promise<{
  error?: string;
  profile?: GitHubProfile;
}> {
  try {
    const clientId = getRequiredEnv("GITHUB_CLIENT_ID");
    const clientSecret = getRequiredEnv("GITHUB_CLIENT_SECRET");
    const redirectUri = getRequiredEnv("GITHUB_REDIRECT_URI");

    const tokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri,
        }),
        cache: "no-store",
      },
    );

    if (!tokenResponse.ok) {
      return { error: "GitHub token request failed." };
    }
    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return { error: "GitHub did not return an access token." };
    }

    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${tokenData.access_token}`,
      "User-Agent": "CS391-OAuth-Assignment",
    };
    const [userResponse, emailResponse] = await Promise.all([
      fetch("https://api.github.com/user", {
        headers,
        cache: "no-store",
      }),
      fetch("https://api.github.com/user/emails", {
        headers,
        cache: "no-store",
      }),
    ]);

    if (!userResponse.ok || !emailResponse.ok) {
      return { error: "Could not load your GitHub profile information." };
    }
    const user = (await userResponse.json()) as GitHubUserResponse;
    const emails = (await emailResponse.json()) as GitHubEmailResponse;
    const primaryEmail =
      emails.find((email) => email.primary && email.verified)?.email ??
      emails.find((email) => email.verified)?.email ??
      emails[0]?.email ??
      "No public email found";

    return {
      profile: {
        avatarUrl: user.avatar_url,
        email: primaryEmail,
        login: user.login,
        name: user.name ?? user.login,
      },
    };
  } catch {
    return { error: "Missing configuration or GitHub returned an error." };
  }
}
