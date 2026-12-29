import { notFound, redirect } from "next/navigation";
import { db, feed, current, all, channelDescription } from "../server";
import { pages, nav } from "../shared";
import Site from "../site";
export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string>>;
};
export async function generateMetadata({ params }: Props) {
  const page = (await params).path?.join("/") || "";
  return {
    title: ((pages as any)[page] || "404") + " | NiksXP",
    robots: { index: Object.hasOwn(nav, page) },
  };
}
export default async function Page({ params, searchParams }: Props) {
  const page = (await params).path?.join("/") || "";
  if (!Object.hasOwn(pages, page)) notFound();
  const query = await searchParams;
  const me = await current(),
    admin = page === "admin";
  if (admin && !me?.admin) redirect(me ? "/" : "/prijava");
  if (["profil", "obnova"].includes(page) && !me) redirect("/prijava");
  const [posts, users, actions, remote, about] = await Promise.all([
    db
      ? all("posts")
      : Promise.resolve(
          ["Akcija", "Sandbox", "Utrke", "Avantura"].map((title, image) => ({
            kind: "category",
            id: title,
            title,
            extra: { image },
          })),
        ),
    db
      ? all(
          "profiles",
          admin
            ? "id,username,avatar,blocked,admin,videos,news,upcoming,promo"
            : "id,username,avatar",
        )
      : [],
    db ? all("actions") : [],
    ["", "videozapisi", "profil", "admin", "pretraga"].includes(page)
      ? feed()
      : [],
    ["o-meni", "pretraga"].includes(page) ? channelDescription() : "",
  ]);
  const live = posts.filter(
    (p: any) =>
      admin ||
      (p.kind !== "report" &&
        (p.kind === "schedule" ||
          !p.published ||
          Date.parse(p.published) <= Date.now())),
  );
  const visible = live.map((p: any) => {
    const u = users.find((u: any) => u.id === p.author);
    return {
      ...p,
      kind: p.kind === "news" && p.extra?.article ? "article" : p.kind,
      author: u?.username,
      avatar: u?.avatar,
    };
  });
  const videos = [
    ...visible.filter((p: any) => p.kind === "video"),
    ...remote.filter(
      (r: any) => !posts.some((p: any) => p.kind === "video" && p.yt === r.yt),
    ),
  ].sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  return (
    <Site
      {...{
        page,
        about,
        query,
        me,
        posts: visible,
        videos,
        users: admin ? users : [],
        actions: actions
          .filter((a) => a.kind !== "favorite" || a.actor === me?.id)
          .map(({ actor, ...a }) => ({ ...a, mine: actor === me?.id })),
      }}
    />
  );
}
