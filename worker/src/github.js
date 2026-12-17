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
  const response = await fetch(url, { method, headers: { ...HEADERS, Authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) });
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

const repoUrl = (env) => `${API}/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}`;
const fileUrl = (env, path) => `${repoUrl(env)}/contents/${path}`;
const MAIN = "heads/main";
// main 在提交期间被别人推进时重试的次数
export const COMMIT_ATTEMPTS = 3;

// main 当前指向的提交
export async function headSha(env, token) {
  return (await call(`${repoUrl(env)}/git/ref/${MAIN}`, token, "GET")).object.sha;
}

// 读某个提交上的文件。文件不存在时返回 null，其他失败照常报错
export async function readFileIfExists(env, token, path, ref = "main") {
  const response = await fetch(`${fileUrl(env, path)}?ref=${ref}`, { headers: { ...HEADERS, Authorization: `Bearer ${token}` } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub GET ${path} answered ${response.status}`);
  const file = await response.json();
  const bytes = Uint8Array.from(atob(file.content.replace(/\s+/g, "")), (char) => char.charCodeAt(0));
  return { text: new TextDecoder().decode(bytes), sha: file.sha };
}

// 新建一个文件。同一路径已经有文件时 GitHub 会拒绝，这里返回 false，不覆盖；路径因此可以当锁用
export async function createFile(env, token, path, text, message) {
  const content = btoa(String.fromCharCode(...new TextEncoder().encode(text)));
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetch(fileUrl(env, path), {
      method: "PUT",
      headers: { ...HEADERS, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ message, content, branch: "main" }),
    });
    if (response.ok) return true;
    if (response.status === 422 && (await response.json()).message.includes('"sha" wasn\'t supplied')) return false;
    // 409 是 main 在这次写入期间被另一次提交推进了，再试就行
    if (response.status !== 409 || attempt + 1 === COMMIT_ATTEMPTS) throw new Error(`GitHub PUT ${path} answered ${response.status}`);
  }
}

// 在 parent 上做一次提交，把 main 移到这个提交。files 每项是 { path, text }，text 为 null 表示删掉这个文件。
// main 已经不在 parent 上时返回 false，由调用方重读后再试；其他失败照常报错
export async function commitTree(env, token, parent, files, message) {
  const base = await call(`${repoUrl(env)}/git/commits/${parent}`, token, "GET");
  const tree = await call(`${repoUrl(env)}/git/trees`, token, "POST", {
    base_tree: base.tree.sha,
    tree: files.map((file) => ({ path: file.path, mode: "100644", type: "blob", ...(file.text === null ? { sha: null } : { content: file.text }) })),
  });
  const commit = await call(`${repoUrl(env)}/git/commits`, token, "POST", { message, tree: tree.sha, parents: [parent] });
  const response = await fetch(`${repoUrl(env)}/git/refs/${MAIN}`, {
    method: "PATCH",
    headers: { ...HEADERS, Authorization: `Bearer ${token}` },
    body: JSON.stringify({ sha: commit.sha, force: false }),
  });
  if (response.ok) return true;
  // 422 是 main 已经不在 parent 上了，其他失败照常报错
  if (response.status !== 422) throw new Error(`GitHub PATCH ${MAIN} answered ${response.status}`);
  return false;
}

// 把几个文件合成一次提交。files 每项是 { path, text, sha }，sha 是读它时的版本（原来没有这个文件就是 null）。
// head 是读这些文件时 main 所在的提交。提交期间 main 被推进时，只保留没被别人改过的文件再试，不覆盖别人的改动。
// 返回实际提交了的路径
export async function commitFiles(env, token, head, files, message) {
  let parent = head;
  let pending = files;
  for (let attempt = 0; attempt < COMMIT_ATTEMPTS && pending.length; attempt += 1) {
    if (attempt) {
      parent = await headSha(env, token);
      const current = await Promise.all(pending.map((file) => readFileIfExists(env, token, file.path, parent)));
      pending = pending.filter((file, i) => (current[i]?.sha ?? null) === file.sha);
      if (!pending.length) break;
    }
    if (await commitTree(env, token, parent, pending, message)) return pending.map((file) => file.path);
  }
  if (pending.length) throw new Error("main kept moving; nothing was committed");
  return [];
}
