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

// 换一个只能写这一个仓库内容的短期令牌，再提交条目文件
export async function publish(env, path, text, message) {
  const jwt = await appJwt(env.GITHUB_APP_ID, env.GITHUB_APP_PRIVATE_KEY, new Date());
  const access = await call(`${API}/app/installations/${env.GITHUB_APP_INSTALLATION_ID}/access_tokens`, jwt, "POST", {
    repositories: [env.GITHUB_REPO],
    permissions: { contents: "write" },
  });
  const content = btoa(String.fromCharCode(...new TextEncoder().encode(text)));
  await call(`${API}/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/contents/${path}`, access.token, "PUT", { message, content, branch: "main" });
}
