import sharp from "sharp";
import { z } from "zod";
import { createHash } from "node:crypto";
import { auth, current, db, check, env, site } from "../server";
import { prefs, kinds } from "../shared";
const str = (n = 120) => z.string().trim().min(1).max(n);
const uuid = z.uuid(),
  yt = z.string().regex(/^[\w-]{11}$/),
  email = z.email(),
  password = z.string().min(8).max(72);
const profile = z.object({
  first_name: str(60),
  last_name: str(60),
  username: z.string().regex(/^[a-z0-9_]{3,24}$/),
});
async function avatar(value: unknown) {
  if (value === "") return "";
  const encoded = z
    .string()
    .max(180000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/)
    .parse(value);
  try {
    const image = sharp(Buffer.from(encoded.split(",")[1], "base64"), {
      limitInputPixels: 256 * 256,
    });
    const meta = await image.metadata();
    if (meta.format !== "jpeg" || meta.width !== 256 || meta.height !== 256)
      throw Error();
    const bytes = await image.resize(160, 160).webp({ quality: 82 }).toBuffer();
    return "data:image/webp;base64," + bytes.toString("base64");
  } catch {
    fail("Neispravna profilna slika.");
  }
}
function url(v: string) {
  return v ? z.url({ protocol: /^https$/ }).parse(v) : "";
}
function fail(message: string): never {
  throw Error(message);
}
function escapeHtml(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
async function mail(to: string, subject: string, body: string, token?: string) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM || !to)
    fail("Slanje e-pošte još nije konfigurirano.");
  const link = site + "/odjava?token=" + token;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to,
      subject,
      html: `<div style="background:#101322;color:white;padding:36px;font:16px/1.6 Arial;border-top:4px solid #8B5CF6"><b style="font-size:28px">Niks<span style="color:#00E5FF">XP</span></b><h2>${escapeHtml(subject)}</h2><p>${escapeHtml(body).replaceAll("\n", "<br>")}</p><br>${token ? '<a style="color:#00E5FF" href="' + link + '">Odjava svih obavijesti</a>' : ""}</div>`,
    }),
  });
  if (!r.ok) fail("Slanje e-pošte nije uspjelo.");
}
export async function POST(req: Request) {
  const result = (message = "Spremljeno.", status = 200) =>
    Response.json({ message }, { status });
  if (
    req.headers.get("origin") !== new URL(site).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return result("Nedopušten zahtjev.", 403);
  if (!db) return result("Potrebno je povezati Supabase.", 503);
  try {
    const raw = await req.text();
    if (raw.length > 200000) return result("Predugačak zahtjev.", 413);
    const d = JSON.parse(raw),
      op = str().parse(d.op);
    const limit = async (key: string, max: number) => {
      const n = check(
        await db!.rpc("consume", {
          k: createHash("sha256").update(key).digest("hex"),
        }),
      );
      if (Number(n) > max) fail("Pokušaj ponovno za minutu.");
    };
    if (op !== "campaign")
      await limit(
        (req.headers.get("x-vercel-forwarded-for") ||
          req.headers.get("x-forwarded-for") ||
          "local") + op,
        ["contact", "signup", "reset"].includes(op) ? 3 : 30,
      );
    const a = (await auth()).auth;
    if (op === "unsubscribe") {
      check(
        await db
          .from("profiles")
          .update({
            videos: false,
            news: false,
            upcoming: false,
            promo: false,
            consent_at: null,
          })
          .eq("unsubscribe", uuid.parse(d.token))
          .select("id")
          .single(),
      );
      return result("Odjavljen/a si sa svih obavijesti.");
    }
    if (op === "contact") {
      await mail(
        env.CONTACT_EMAIL!,
        "Kontakt · " + str(60).parse(d.title),
        email.parse(d.email) + "\n" + str(3000).parse(d.body),
      );
      return result("Poruka je poslana.");
    }
    if (op === "signup") {
      const { error } = await a.signUp({
        email: email.parse(d.email),
        password: password.parse(d.password),
        options: { data: { ...profile.parse(d), promo: d.promo === "on" } },
      });
      if (error) fail("Provjeri podatke ili odaberi drugo korisničko ime.");
      return result("Provjeri e-poštu za potvrdu računa.");
    }
    if (op === "login") {
      const { error } = await a.signInWithPassword({
        email: email.parse(d.email),
        password: password.parse(d.password),
      });
      if (error || !(await current())) {
        await a.signOut({ scope: "local" });
        fail("Prijava nije uspjela. Provjeri podatke i potvrdu računa.");
      }
      return result();
    }
    if (op === "logout") {
      await a.signOut();
      return result();
    }
    if (op === "reset") {
      check(await a.resetPasswordForEmail(email.parse(d.email)));
      return result("Ako račun postoji, provjeri e-poštu.");
    }
    const me = await current();
    if (!me) return result("Potrebna je prijava.", 401);
    await limit(me.id + (op === "campaign" ? "campaign" : ""), 30);
    if (op === "password") {
      check(await a.updateUser({ password: password.parse(d.password) }));
      return result();
    }
    if (op === "delete") {
      if (d.confirm !== me.username) fail("Upiši svoje korisničko ime.");
      check(await db.auth.admin.deleteUser(me.id));
      await a.signOut({ scope: "local" });
      return result();
    }
    if (op === "profile") {
      check(
        await db
          .from("profiles")
          .update({
            ...profile.parse(d),
            ...(d.avatar === undefined
              ? {}
              : { avatar: await avatar(d.avatar) }),
            ...Object.fromEntries(
              Object.keys(prefs).map((k) => [k, d[k] === "on"]),
            ),
            ...(me.promo !== (d.promo === "on")
              ? { consent_at: d.promo === "on" ? new Date() : null }
              : {}),
          })
          .eq("id", me.id),
      );
      return result();
    }
    const parent = async (kinds: string[]) => {
      const p = check(
        await db!
          .from("posts")
          .select("*")
          .eq("id", uuid.parse(d.parent))
          .in("kind", kinds)
          .lte("published", new Date().toISOString())
          .single(),
      );
      return p!;
    };
    if (["topic", "comment", "reply", "suggest", "report"].includes(op)) {
      await limit("post" + me.id, 6);
      const p =
        op === "report"
          ? await parent(["topic", "comment", "reply", "suggest"])
          : op === "reply"
            ? await parent(["topic"])
            : null;
      check(
        await db.from("posts").insert({
          author: me.id,
          kind: op,
          parent: p?.id,
          yt: op === "comment" ? yt.parse(d.yt) : null,
          category: op === "topic" ? str(60).parse(d.category) : "",
          title: ["topic", "suggest"].includes(op) ? str().parse(d.title) : "",
          body: str(2000).parse(d.body),
        }),
      );
      return result();
    }
    if (["favorite", "like", "vote"].includes(op)) {
      const p =
        op === "favorite"
          ? null
          : await parent([op === "like" ? "comment" : "poll"]);
      const key = { actor: me.id, kind: op, target: p?.id || yt.parse(d.yt) };
      if (op === "vote")
        check(
          await db.from("actions").insert({
            ...key,
            post: p.id,
            choice: z.coerce
              .number()
              .int()
              .min(0)
              .max(p.extra.options.length - 1)
              .parse(d.choice),
          }),
        );
      else if (d.remove) check(await db.from("actions").delete().match(key));
      else check(await db.from("actions").upsert({ ...key, post: p?.id }));
      return result();
    }
    if (!me.admin) return result("Zabranjeno.", 403);
    if (op === "block")
      check(
        await db
          .from("profiles")
          .update({ blocked: !!d.blocked })
          .eq("id", uuid.parse(d.id))
          .eq("admin", false),
      );
    else if (op === "remove")
      check(await db.from("posts").delete().eq("id", uuid.parse(d.id)));
    else if (op === "save") {
      const kind = z.enum(Object.keys(kinds)).parse(d.kind);
      const extra: any = {};
      // Compatible with the deployed posts.kind constraint.
      if (kind === "article") {
        extra.article = true;
        str(12000).parse(d.body);
      }
      if (kind === "article" || kind === "news") {
        extra.cover = url(d.cover);
        extra.image = z.coerce
          .number()
          .int()
          .min(0)
          .max(4)
          .parse(d.image ?? 4);
      }
      if (kind === "settings")
        for (const k of ["logo", "instagram", "facebook", "tiktok"])
          extra[k] = url(d[k]);
      if (kind === "poll")
        extra.options = z
          .array(str(100))
          .min(2)
          .max(10)
          .parse(str(1100).parse(d.options).split("\n"));
      if (kind === "category")
        extra.image = z.coerce.number().int().min(0).max(3).parse(d.image);
      const post = {
        kind: kind === "article" ? "news" : kind,
        extra,
        title: str(180).parse(d.title),
        body: z
          .string()
          .max(12000)
          .parse(d.body || ""),
        category: z
          .string()
          .max(60)
          .parse(d.category || ""),
        yt: kind === "video" ? yt.parse(d.yt) : null,
        featured: d.featured === "on",
        published: d.published
          ? z.iso.datetime().parse(d.published)
          : new Date().toISOString(),
      };
      if (d.id && kind !== "poll")
        check(
          await db
            .from("posts")
            .update(post)
            .eq("id", uuid.parse(d.id))
            .eq("kind", post.kind),
        );
      else check(await db.from("posts").insert(post));
    } else if (op === "campaign") {
      const field = z.enum(Object.keys(prefs)).parse(d.field);
      const ids = z.array(uuid).max(1).min(1).parse(d.ids);
      const recipient = check(
        await db
          .from("profiles")
          .select("unsubscribe")
          .eq("id", ids[0])
          .eq(field, true)
          .eq("blocked", false)
          .maybeSingle(),
      );
      if (!recipient) return result("Preskočeno.");
      const { user } = check(await db.auth.admin.getUserById(ids[0]));
      if (!user?.email_confirmed_at || !user.email)
        return result("Preskočeno.");
      await mail(
        user.email,
        str().parse(d.title),
        str(8000).parse(d.body),
        recipient.unsubscribe,
      );
      return result("Poslano.");
    } else fail("Nepoznata radnja.");
    return result();
  } catch (e) {
    return result(
      e instanceof z.ZodError
        ? "Provjeri sva polja i njihov format."
        : e instanceof Error && e.constructor === Error
          ? e.message
          : "Zahtjev nije uspio.",
      400,
    );
  }
}
