import { prisma } from "@oscp/db";

/** First path segment after github.com/ — works for profile URLs and repo URLs (uses owner). */
export function extractGitHubLogin(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  if (!s.includes("github.com")) {
    if (/^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/.test(s)) return s;
    return null;
  }
  try {
    const u = s.startsWith("http") ? new URL(s) : new URL(`https://${s}`);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts[0] ? decodeURIComponent(parts[0]) : null;
  } catch {
    return null;
  }
}

function serverAuthHeaders(): HeadersInit {
  const token = process.env.GITHUB_TOKEN?.trim();
  const base = { Accept: "application/vnd.github+json", "User-Agent": "oscp-onboarding" };
  if (token) return { ...base, Authorization: `Bearer ${token}` };
  return base;
}

function withTimeout(ms: number): { signal: AbortSignal; cancel: () => void } {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  return { signal: ac.signal, cancel: () => clearTimeout(t) };
}

async function ghJson<T>(url: string, userOAuthToken?: string): Promise<T> {
  const headers: HeadersInit = userOAuthToken
    ? {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${userOAuthToken}`,
        "User-Agent": "oscp-onboarding",
      }
    : serverAuthHeaders();

  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const { signal, cancel } = withTimeout(12_000);
    try {
      const res = await fetch(url, { headers, signal });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(`GitHub ${res.status} ${res.statusText}: ${t.slice(0, 300)}`);
      }
      return res.json() as Promise<T>;
    } catch (e) {
      lastErr = e;
      // Retry only on likely-transient fetch failures.
      const msg = e instanceof Error ? e.message : String(e);
      const transient =
        msg.includes("fetch failed") || msg.includes("ECONNRESET") || msg.includes("ETIMEDOUT");
      if (!transient || attempt === 3) {
        const detail = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
        throw new Error(`GitHub request failed (attempt ${attempt}/3) url=${url} err=${detail}`);
      }
      await new Promise((r) => setTimeout(r, 350 * attempt));
    } finally {
      cancel();
    }
  }
  throw lastErr instanceof Error
    ? lastErr
    : new Error(`GitHub request failed url=${url} err=${String(lastErr)}`);
}

type GitHubUser = {
  login: string;
  html_url: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  name?: string | null;
  total_private_repos?: number;
};

type Repo = {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  archived: boolean;
  private?: boolean;
  topics?: string[];
};

async function storeGitHubAssets(
  userProfileId: string,
  user: GitHubUser,
  repos: Repo[],
  source: "github_public_api" | "github_oauth_api",
) {
  await prisma.userAsset.deleteMany({
    where: { userProfileId, type: { in: ["github_profile", "github_repo"] } },
  });

  await prisma.userAsset.create({
    data: {
      userProfileId,
      type: "github_profile",
      label: user.name ?? user.login,
      uri: user.html_url,
      techStack: [],
      metrics: {
        login: user.login,
        public_repos: user.public_repos,
        followers: user.followers,
        bio: user.bio,
        company: user.company,
        location: user.location,
        ingestedAt: new Date().toISOString(),
        source,
        ...(typeof user.total_private_repos === "number"
          ? { total_private_repos: user.total_private_repos }
          : {}),
      },
    },
  });

  for (const r of repos.slice(0, 30)) {
    const lang = r.language ? [r.language] : [];
    const topics = r.topics?.length ? r.topics : [];
    await prisma.userAsset.create({
      data: {
        userProfileId,
        type: "github_repo",
        label: r.name,
        uri: r.html_url,
        techStack: [...new Set([...lang, ...topics])].slice(0, 20),
        metrics: {
          stars: r.stargazers_count,
          forks: r.forks_count,
          archived: r.archived,
          description: r.description,
          ...(typeof r.private === "boolean" ? { private: r.private } : {}),
        },
      },
    });
  }
}

/** Public repos only (optional server token for higher rate limits). */
export async function enrichGitHubPublicAssets(userProfileId: string, githubProfileOrUrl: string) {
  const login = extractGitHubLogin(githubProfileOrUrl);
  if (!login) return { skipped: true as const, reason: "invalid_github_ref" };

  const user = await ghJson<GitHubUser>(
    `https://api.github.com/users/${encodeURIComponent(login)}`,
  );
  const repos = await ghJson<Repo[]>(
    `https://api.github.com/users/${encodeURIComponent(login)}/repos?per_page=30&sort=updated`,
  );
  await storeGitHubAssets(userProfileId, user, repos, "github_public_api");
  return { skipped: false as const, login: user.login, repos: repos.length };
}

/** Authenticated user: includes accessible private repos when `repo` scope was granted. */
export async function enrichGitHubOAuthAssets(userProfileId: string, userAccessToken: string) {
  const user = await ghJson<GitHubUser>("https://api.github.com/user", userAccessToken);
  const repos = await ghJson<Repo[]>(
    "https://api.github.com/user/repos?per_page=30&sort=updated&affiliation=owner",
    userAccessToken,
  );
  await storeGitHubAssets(userProfileId, user, repos, "github_oauth_api");
  return { skipped: false as const, login: user.login, repos: repos.length };
}
