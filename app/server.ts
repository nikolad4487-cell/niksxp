import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { XMLParser } from "fast-xml-parser";
import { channel, youtube } from "./shared";
export const env = process.env,
  site = env.SITE_URL || "http://localhost:3000";
export const db =
  env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.SUPABASE_ANON_KEY
    ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
export async function auth() {
  const jar = await cookies();
  return createServerClient(env.SUPABASE_URL!, env.SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => {
        try {
          values.forEach(({ name, value, options }) =>
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: site.startsWith("https"),
            }),
          );
        } catch {
          /* read-only server component */
        }
      },
    },
  });
}
export function check<T>(res: { data: T; error: unknown }) {
  if (res.error) throw new Error("Operacija nije uspjela.");
  return res.data;
}
export async function current() {
  if (!db) return null;
  const {
    data: { user },
  } = await (await auth()).auth.getUser();
  if (!user?.email_confirmed_at) return null;
  const me = check(
    await db
      .from("profiles")
      .select(
        "id,username,first_name,last_name,avatar,admin,blocked,videos,news,upcoming,promo",
      )
      .eq("id", user.id)
      .single(),
  );
  return me && !me.blocked ? { ...me, email: user.email } : null;
}
export async function all(table: string, columns = "*") {
  const rows: any[] = [];
  for (let i = 0; ; i += 500) {
    let query = db!
      .from(table)
      .select(columns)
      .order(table === "actions" ? "actor" : "id");
    if (table === "actions") query = query.order("kind").order("target");
    const batch = check(await query.range(i, i + 499))!;
    rows.push(...batch);
    if (batch.length < 500) return rows;
  }
}
async function request(url: string) {
  const r = await fetch(url, {
    next: { revalidate: 600 },
    signal: AbortSignal.timeout(4500),
  });
  if (!r.ok) throw Error();
  return r;
}
export async function channelDescription() {
  if (!env.YOUTUBE_API_KEY) return "";
  try {
    const params = new URLSearchParams({
      part: "snippet",
      forHandle: youtube.split("/").pop()!,
      key: env.YOUTUBE_API_KEY,
    });
    const response = await request(
      "https://www.googleapis.com/youtube/v3/channels?" + params,
    );
    const description = (await response.json()).items?.[0]?.snippet
      ?.description;
    return typeof description === "string" ? description.trim() : "";
  } catch {
    return "";
  }
}
export async function feed() {
  try {
    if (env.YOUTUBE_API_KEY) {
      const data = await (
        await request(
          "https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=UU" +
            channel.slice(2) +
            "&key=" +
            env.YOUTUBE_API_KEY,
        )
      ).json();
      return data.items
        .filter((i: any) => i.snippet.videoOwnerChannelId === channel)
        .map(({ snippet: s }: any) => ({
          yt: s.resourceId.videoId,
          title: s.title,
          published: s.publishedAt,
        }));
    }
  } catch {}
  try {
    const xml = await (
      await request(
        "https://www.youtube.com/feeds/videos.xml?channel_id=" + channel,
      )
    ).text();
    return [new XMLParser({ processEntities: false }).parse(xml).feed.entry]
      .flat()
      .map((i) => ({
        yt: i["yt:videoId"],
        title: String(i.title),
        published: i.published,
      }));
  } catch {
    return [];
  }
}
