import sharp from "sharp";
import http from "node:http";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
// Isolated local fixtures, never use production keys or an external auth service here.
const user = {
  id: crypto.randomUUID(),
  email: "test@example.invalid",
  email_confirmed_at: new Date().toISOString(),
  username: "tester",
  admin: false,
  blocked: false,
};
const posts = [];
const mock = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  let raw = "";
  for await (const part of req) raw += part;
  const body = raw ? JSON.parse(raw) : {};
  res.setHeader("content-type", "application/json");
  const send = (value) => res.end(JSON.stringify(value));
  switch (url.pathname) {
    case "/auth/v1/token":
      return send({
        user,
        access_token: "local-fixture",
        refresh_token: "local-test",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
      });
    case "/auth/v1/user":
      return send(user);
    case "/rest/v1/rpc/consume":
      return send(1);
    case "/rest/v1/profiles":
      if (req.method === "PATCH") Object.assign(user, body);
      return send(url.searchParams.has("id") ? user : [user]);
    case "/rest/v1/posts":
      if (req.method === "POST")
        posts.push({
          id: crypto.randomUUID(),
          published: new Date().toISOString(),
          ...body,
        });
      return send(posts);
    case "/rest/v1/actions":
      return send([]);
    default:
      res.statusCode = 404;
      send({});
  }
});
mock.listen(3701, "127.0.0.1");
await once(mock, "listening");
const origin = "http://127.0.0.1:3702";
const app = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3702"],
  {
    stdio: "inherit",
    env: {
      PATH: process.env.PATH,
      SITE_URL: origin,
      SUPABASE_URL: "http://127.0.0.1:3701",
      SUPABASE_ANON_KEY: "test-only",
      SUPABASE_SERVICE_ROLE_KEY: "test-only",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
);
try {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(origin + "/robots.txt");
      break;
    } catch {
      await delay(200);
    }
  }
  const headers = { origin, "content-type": "application/json" };
  const post = (op, data = {}) =>
    fetch(origin + "/api", {
      method: "POST",
      headers,
      body: JSON.stringify({ op, ...data }),
    });
  async function checkHeader(admin) {
    const res = await fetch(origin + "/o-meni", { headers });
    const html = await res.text();
    assert.equal(res.status, 200);
    assert.equal(html.split("</header>")[0].includes('href="/admin"'), admin);
    assert.match(html, /youtube.com\/@niksxpyt/);
  }
  await checkHeader(false);
  const news = { title: "Vijesti", kind: "news" };
  assert.equal((await post("save", news)).status, 401);
  const login = await post("login", {
    email: user.email,
    password: "test-password",
  });
  assert.equal(login.status, 200, await login.text());
  headers.cookie = login.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const profile = {
    first_name: "Test",
    last_name: "Tester",
    username: user.username,
  };
  const jpeg = await sharp("public/0.webp").resize(256, 256).jpeg().toBuffer();
  const avatar = "data:image/jpeg;base64," + jpeg.toString("base64");
  assert.equal((await post("profile", { ...profile, avatar })).status, 200);
  assert.match(user.avatar, /^data:image\/webp;base64,/);
  const saved = user.avatar;
  assert.equal((await post("profile", profile)).status, 200);
  assert.equal(user.avatar, saved);
  assert.equal(
    (
      await post("profile", {
        ...profile,
        avatar: "data:image/jpeg;base64,YQ==",
      })
    ).status,
    400,
  );
  assert.equal((await post("profile", { ...profile, avatar: "" })).status, 200);
  assert.equal(user.avatar, "");
  await checkHeader(false);
  assert.match(headers.cookie, /sb-/);
  assert.equal((await post("save", news)).status, 403);
  assert.equal(
    (await post("topic", { title: "Bok", body: "Poruka", category: "Akcija" }))
      .status,
    200,
  );
  assert.equal(posts[0].author, user.id);
  user.admin = true;
  await checkHeader(true);
  assert.equal((await post("save", news)).status, 200);
  assert.equal(posts[1].title, news.title);
  assert.equal(
    (await post("save", { kind: "video", title: "Test", yt: "invalid" }))
      .status,
    400,
  );
  const article = {
    kind: "article",
    title: "Čarobni svijet",
    body: "Vodič kroz svijet",
    image: 1,
  };
  assert.equal((await post("save", article)).status, 200);
  assert.equal(posts.at(-1).extra.article, true);
  assert.equal(posts.at(-1).kind, "news");
  assert.equal((await post("save", { ...article, body: "" })).status, 400);
  assert.equal(
    (
      await post("save", {
        ...article,
        title: "HiddenFuture",
        published: "2099-01-01T00:00:00.000Z",
      })
    ).status,
    200,
  );
  posts.push({
    kind: "report",
    title: "HiddenReport",
    id: crypto.randomUUID(),
    published: new Date().toISOString(),
  });
  const html = await (await fetch(origin + "/pretraga")).text();
  assert.match(html, /Čarobni svijet/);
  assert.doesNotMatch(html, /HiddenFuture|HiddenReport/);
  user.blocked = true;
  await checkHeader(false);
  assert.equal((await post("save", news)).status, 401);
  console.log(
    "OK: session cookie, forum author, server role check, publishing, ID validation, blocked account",
  );
} finally {
  app.kill();
  mock.close();
}
