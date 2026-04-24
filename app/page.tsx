import Image from "next/image";
import { cookies } from "next/headers";
import { exchangeCodeForUser, hasGitHubEnv } from "@/lib/github";

type HomeProps = {
  searchParams: Promise<{
    code?: string;
    error?: string;
    state?: string;
  }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const savedState = cookieStore.get("github_oauth_state")?.value;

  let errorMessage = "";
  let profile = null;

  if (params.error) {
    errorMessage = "Sign in was cancelled or denied by GitHub.";
  } else if (params.code) {
    if (!params.state || !savedState || params.state !== savedState) {
      errorMessage = "OAuth state didnt match. Please try again!.";
    } else {
      const result = await exchangeCodeForUser(params.code);

      if (result.error) {
        errorMessage = result.error;
      } else {
        profile = result.profile;
      }
    }
  }

  const envReady = hasGitHubEnv();

  return (
    <main className="flex flex-col items-center bg-blue-200 p-4 min-h-screen">
      <div className="w-full max-w-[700px]">
        {!envReady ? (
          <section className="bg-white rounded-xl p-4 m-2">
            <h1 className="font-bold text-[32px]">GitHub OAuth Demo</h1>
            <p className="mt-3 text-[16px]">
              Add your GitHub environment variables in <code>.env.local</code>:
              <code> GITHUB_CLIENT_ID</code>, <code>GITHUB_CLIENT_SECRET</code>,
              and <code>GITHUB_REDIRECT_URI</code>.
            </p>
          </section>
        ) : profile ? (
          <section className="bg-white rounded-xl p-4 m-2">
            <h1 className="font-bold text-[32px]">User Information</h1>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Image
                src={profile.avatarUrl}
                alt={`${profile.name}'s profile`}
                width={90}
                height={90}
                className="rounded-full"
              />
              <div className="text-[16px]">
                <p>
                  <span className="font-semibold">Name:</span> {profile.name}
                </p>
                <p>
                  <span className="font-semibold">Email:</span> {profile.email}
                </p>
                <p>
                  <span className="font-semibold">Username:</span> {profile.login}
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section className="bg-white rounded-xl p-4 m-2">
            <h1 className="font-bold text-[32px]">GitHub OAuth Demo</h1>
            <p className="mt-3 text-[16px]">
              Click the button below to log in with GitHub and view your basic
              profile information.
            </p>
            <a
              href="/api/auth/github"
              className="inline-block bg-white border border-black p-2 mt-4 text-[16px]"
            >
              Login with GitHub
            </a>
          </section>
        )}

        {errorMessage ? (
          <section className="bg-red-100 rounded-xl p-4 m-2 text-[16px]">
            {errorMessage}
          </section>
        ) : null}
      </div>
    </main>
  );
}
