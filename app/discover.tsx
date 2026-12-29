"use client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Search,
  Clock3,
  Layers,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import { nav, pages, copy } from "./shared";
export const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
export const cover = (p: any) =>
  p.extra?.cover ||
  "/" + (["0", "1", "2", "3", "hero"][p.extra?.image] || "hero") + ".webp";
export const stamp = (value: string) =>
  new Date(value).toLocaleString("hr-HR", {
    timeZone: "Europe/Zagreb",
    dateStyle: "medium",
    timeStyle: "short",
  });
const types: Record<string, string> = {
  video: "Videozapisi",
  article: "Objave",
  news: "Novosti",
  category: "Kategorije",
  schedule: "Raspored",
  topic: "Forum",
  reply: "Odgovori",
  comment: "Komentari",
  suggest: "Prijedlozi",
  poll: "Ankete",
};
function link(p: any) {
  switch (p.kind) {
    case "video":
      return "/videozapisi?v=" + p.yt;
    case "comment":
      return "/videozapisi?v=" + p.yt + "#p" + p.id;
    case "category":
      return "/videozapisi?k=" + encodeURIComponent(p.title);
    case "article":
      return "/objave?id=" + p.id;
    case "news":
      return "/novosti?id=" + p.id;
    case "reply":
    case "topic":
      return (
        "/zajednica?forum=" +
        encodeURIComponent(p.category) +
        (p.kind === "reply" ? "&reply=1" : "") +
        "#p" +
        p.id
      );
    case "schedule":
      return "/raspored#p" + p.id;
    default:
      return "/zajednica#p" + p.id;
  }
}
export function Discover({ posts, videos, query, about }: any) {
  const [q, setQ] = useState(String(query.q || "")),
    [filter, setFilter] = useState("");
  const terms = normalize(q.trim()).split(/\s+/);
  const all = [
    ...videos.map((v: any) => ({ ...v, kind: "video" })),
    ...posts
      .filter((p: any) => types[p.kind] && p.kind !== "video")
      .map((p: any) =>
        p.kind === "reply"
          ? {
              ...p,
              category: posts.find((t: any) => t.id === p.parent)?.category,
            }
          : p,
      ),
    ...Object.entries(pages)
      .filter(
        ([k]) =>
          Object.hasOwn(nav, k) ||
          [
            "registracija",
            "prijava",
            "uvjeti",
            "privatnost",
            "kolacici",
            "reset",
          ].includes(k),
      )
      .map(([k, title]) => ({
        title,
        kind: "page",
        href: "/" + k,
        body:
          k === "o-meni"
            ? about ||
              posts.find((p: any) => p.kind === "settings")?.body ||
              copy[k]
            : k === "privatnost"
              ? copy[k] +
                " " +
                copy.privola +
                " kontakt. Imaš pravo pritužbe AZOP-u."
              : copy[k],
      })),
  ];
  const results = all.filter((p) => {
    const text = normalize(
      [
        types[p.kind],
        p.title,
        p.body,
        p.category,
        p.author,
        ...(p.extra?.options || []),
      ].join(" "),
    );
    return terms.every((t) => text.includes(t));
  });
  const shown = results.filter((p) => !filter || filter === p.kind);
  return (
    <section className="finder">
      <form action="/pretraga" className="findbox">
        <Search />
        <input
          autoFocus
          type="search"
          name="q"
          aria-label="Pretraži cijelu stranicu"
          placeholder="Pretraži objave, igre, videozapise…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setFilter("");
          }}
        />
        <button className="btn" aria-label="Traži">
          <ArrowRight />
        </button>
      </form>
      <div className="chips">
        {Object.entries({ "": "Sve", ...types, page: "Stranice" }).map(
          ([k, label]) => {
            const n = k
              ? results.filter((p) => p.kind === k).length
              : results.length;
            return (
              (n > 0 || !k) && (
                <button
                  key={k}
                  aria-pressed={filter === k}
                  onClick={() => setFilter(k)}
                >
                  {label} · {n}
                </button>
              )
            );
          },
        )}
      </div>
      {shown.map((p) => (
        <a className="result" key={p.href || link(p)} href={p.href || link(p)}>
          <Layers />
          <div>
            <small>
              {types[p.kind] || "Stranice"} {p.author && " · " + p.author}
            </small>
            <b>{p.title || p.body}</b>
            {p.title && p.body && <p>{p.body}</p>}
          </div>
          <ChevronRight />
        </a>
      ))}
      {!shown.length && (
        <Empty text="Nema rezultata. Pokušaj s kraćim pojmom." />
      )}
    </section>
  );
}
export function Empty({ text, children }: any) {
  return (
    <div className="empty">
      <Layers />
      <p>{text}</p>
      {children}
    </div>
  );
}
export function Stories({ items, id, kind, home = false, admin }: any) {
  const name = kind === "article" ? "Objave" : "Novosti";
  const p = items.find((x: any) => x.id === id);
  if (p)
    return (
      <section className="reading">
        <a href={kind === "article" ? "/objave" : "/novosti"}>
          <ArrowLeft size={17} /> {name}
        </a>
        <img src={cover(p)} alt="" />
        <small>{stamp(p.published)} · NiksXP</small>
        <h2>{p.title}</h2>
        <p>{p.body}</p>
      </section>
    );
  if (!items.length || id)
    return (
      <Empty text={id ? "Objava nije dostupna." : "Ovdje još nema objava."}>
        {admin && (
          <a href={"/admin?tab=" + kind + "&new=1"}>Napiši prvu objavu →</a>
        )}
        <a href="/zajednica">Istraži zajednicu →</a>
      </Empty>
    );
  return (
    <div className="stories">
      {items.slice(0, home ? 3 : undefined).map((p: any) => (
        <a key={p.id} href={link(p)}>
          <img alt="" src={cover(p)} />
          <div>
            <small>
              <Clock3 size={14} />
              {stamp(p.published)}
            </small>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
            <b>
              Pročitaj više <ArrowRight size={16} />
            </b>
          </div>
        </a>
      ))}
    </div>
  );
}
export function Schedule({ items }: any) {
  if (!items.length)
    return (
      <Empty text="Još nema zakazanih videozapisa.">
        <a href="/videozapisi">Pogledaj videozapise →</a>
      </Empty>
    );
  return (
    <div>
      {items.reverse().map((p: any) => (
        <article key={p.id} id={"p" + p.id} className="event">
          <CalendarDays />
          <div>
            <small>{stamp(p.published)} · Zagreb</small>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
