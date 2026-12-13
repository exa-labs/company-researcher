import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;

// GitHub usernames: 1-39 alphanumerics or single hyphens, not starting or
// ending with a hyphen. Anything else is rejected before a request is made, so
// callers can only ever reach /users/<name> and /users/<name>/repos.
const GITHUB_USERNAME = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

// Only the fields GitHubDisplay renders are returned to the browser.
function pickProfile(profile: Record<string, unknown>) {
  return {
    name: profile.name,
    login: profile.login,
    bio: profile.bio,
    followers: profile.followers,
    following: profile.following,
    public_repos: profile.public_repos,
    avatar_url: profile.avatar_url,
    html_url: profile.html_url,
    location: profile.location,
    blog: profile.blog,
  };
}

function pickRepository(repo: Record<string, unknown>) {
  return {
    id: repo.id,
    name: repo.name,
    html_url: repo.html_url,
    description: repo.description,
    visibility: repo.visibility,
    language: repo.language,
    stargazers_count: repo.stargazers_count,
    forks_count: repo.forks_count,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get('username');

  if (!username || !GITHUB_USERNAME.test(username)) {
    return NextResponse.json({ error: 'A valid GitHub username is required' }, { status: 400 });
  }

  const headers: HeadersInit = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'company-researcher',
  };

  // Optional, for rate limits only. Use a fine-grained token with no
  // repository or organisation permissions: it only ever reads public profiles.
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const user = encodeURIComponent(username);

  try {
    const [profileResponse, reposResponse] = await Promise.all([
      fetch(`https://api.github.com/users/${user}`, { headers }),
      fetch(
        `https://api.github.com/users/${user}/repos?sort=stars&direction=desc&per_page=6`,
        { headers }
      ),
    ]);

    // Upstream error bodies are not passed through to the caller.
    if (!profileResponse.ok || !reposResponse.ok) {
      const status = profileResponse.status === 404 ? 404 : 502;
      return NextResponse.json({ error: 'Failed to fetch GitHub data' }, { status });
    }

    const profile = await profileResponse.json();
    const repositories = await reposResponse.json();

    return NextResponse.json({
      ...pickProfile(profile),
      repositories: Array.isArray(repositories) ? repositories.map(pickRepository) : [],
    });
  } catch (error) {
    console.error('GitHub API error:', error);
    return NextResponse.json({ error: 'Failed to fetch GitHub data' }, { status: 500 });
  }
}
