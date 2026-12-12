const API = "https://api.github.com";
const HEADERS = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "agent-community-intake" };

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemBytes(pem) {
  const body = pem.replace(/-----[A-Z ]+-----/g, "").replace(/\s+/g, "");
  return Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
}

// GitHub App 的身份凭证：用私钥签一个 10 分钟内有效的 JWT。私钥要是 PKCS#8 格式
export async function appJwt(appId, privateKeyPem, now) {
  const encoder = new TextEncoder();
  const seconds = Math.floor(now.getTime() / 1000);
  const header = base64url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const payload = base64url(encoder.encode(JSON.stringify({ iat: seconds - 60, exp: seconds + 540, iss: appId })));
  const key = await crypto.subtle.importKey("pkcs8", pemBytes(privateKeyPem), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(`${header}.${payload}`));
  return `${header}.${payload}.${base64url(new Uint8Array(signature))}`;
}

async function call(url, token, method, body) {
  const response = await fetch(url, { method, headers: { ...HEADERS, Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`GitHub ${method} ${new URL(url).pathname} answered ${response.status}`);
  return response.json();
}

// 换一个只能写这一个仓库内容的短期令牌
export async function repoToken(env) {
  const jwt = await appJwt(env.GITHUB_APP_ID, env.GITHUB_APP_PRIVATE_KEY, new Date());
  const access = await call(`${API}/app/installations/${env.GITHUB_APP_INSTALLATION_ID}/access_tokens`, jwt, "POST", {
    repositories: [env.GITHUB_REPO],
    permissions: { contents: "write" },
  });
  return access.token;
}

const fileUrl = (env, path) => `${API}/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}`;

export async function readFile(env, token, path) {
  const file = await call(`${fileUrl(env, path)}?ref=main`, token, "GET");
  const bytes = Uint8Array.from(atob(file.content.replace(/\s+/g, "")), (char) => char.charCodeAt(0));
  return { text: new TextDecoder().decode(bytes), sha: file.sha };
}

// 文件不存在时返回 null，其他失败照常报错
export async function readFileIfExists(env, token, path) {
  const response = await fetch(`${fileUrl(env, path)}?ref=main`, { headers: { ...HEADERS, Authorization: `Bearer ${token}` } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub GET ${path} answered ${response.status}`);
  const file = await response.json();
  const bytes = Uint8Array.from(atob(file.content.replace(/\s+/g, "")), (char) => char.charCodeAt(0));
  return { text: new TextDecoder().decode(bytes), sha: file.sha };
}

// 提交一个文件。改已有文件时要带上它当前的 sha，期间被别人改过就会失败，不会覆盖
export async function writeFile(env, token, path, text, message, sha) {
  const content = btoa(String.fromCharCode(...new TextEncoder().encode(text)));
  await call(fileUrl(env, path), token, "PUT", { message, content, branch: "main", sha });
}
