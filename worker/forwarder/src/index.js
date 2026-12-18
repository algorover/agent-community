// 收稿接口搬到 community.algorover.ai 之前的旧地址，留在原来的 Cloudflare 账号里，只做转发：
// 还在往这里投稿的请求原样转到新地址，附上用户的 IP 和共用密钥，新地址据此照常按 IP 限流。
// 这里不存任何东西
const TARGET = "https://community.algorover.ai";

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url);
    const headers = new Headers(request.headers);
    headers.set("X-Intake-Client-IP", request.headers.get("CF-Connecting-IP") ?? "unknown");
    headers.set("X-Intake-Forward-Key", env.FORWARD_KEY);
    return fetch(`${TARGET}${pathname}${search}`, { method: request.method, headers, body: request.body });
  },
};
