"use client";
import { useEffect, useState } from "react";
import {
  Play,
  Gamepad2,
  UserRound,
  Menu,
  X,
  Search,
  ArrowRight,
  ChevronRight,
  Heart,
  ThumbsUp,
  CalendarDays,
  Users,
  Newspaper,
  Crosshair,
  Blocks,
  Car,
  Swords,
} from "lucide-react";
import { nav, pages, channel, youtube } from "./shared";
import { Form, Field, Account, Admin } from "./forms";
const watch = (id: string) => "/videozapisi?v=" + id;
const date = (v: string) =>
  new Date(v).toLocaleString("hr-HR", {
    timeZone: "Europe/Zagreb",
    dateStyle: "medium",
    timeStyle: "short",
  });
function YT() {
  return (
    <svg width="23" height="18" viewBox="0 0 24 18">
      <rect y="1" width="24" height="16" rx="5" fill="#ff2645" />
      <path fill="white" d="M10 5v8l6-4z" />
    </svg>
  );
}
export default function Site(props: any) {
  const { page, query, me, posts, actions, videos } = props;
  const [open, toggle] = useState(false),
    [search, setSearch] = useState(query.q || ""),
    [cat, setCat] = useState(query.k || ""),
    [consent, allow] = useState(false),
    [play, start] = useState(false);
  useEffect(() => {
    const yes = localStorage.getItem("external") === "yes";
    allow(yes);
    if (!yes || document.getElementById("niksxp-adsense")) return;
    const script = document.createElement("script");
    script.id = "niksxp-adsense";
    script.async = true;
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7801390256645241";
    script.crossOrigin = "anonymous";
    document.head.append(script);
  }, []);
  const list = (k: string) =>
    posts
      .filter((p: any) => p.kind === k)
      .sort(
        (a: any, b: any) => Date.parse(b.published) - Date.parse(a.published),
      );
  const cats = list("category").sort(
      (a: any, b: any) => a.extra.image - b.extra.image,
    ),
    config = list("settings")[0],
    social = config?.extra || {};
  const brand = (
    <a className="brand" href="/">
      <img src={social.logo || "/logo.svg"} alt="" />
      {config?.title && config.title !== "NiksXP" ? (
        config.title
      ) : (
        <>
          Niks<span>XP</span>
        </>
      )}
    </a>
  );
  const subscribe = (
    <a
      className="btn secondary"
      href={
        "https://www.youtube.com/channel/" + channel + "?sub_confirmation=1"
      }
    >
      <YT />
      Pretplati se
    </a>
  );
  const login = <a href="/prijava">Prijavi se za sudjelovanje</a>;
  const heading = (Icon: any, title: string, path?: string) => (
    <div className="heading">
      <h2>
        <Icon />
        {title}
      </h2>
      {path && (
        <a href={path}>
          Prikaži sve <ArrowRight size={17} />
        </a>
      )}
    </div>
  );
  const categories = (
    <div className="tiles">
      {cats.map((p: any) => {
        const Icon =
          [Crosshair, Blocks, Car, Swords][p.extra.image] || Gamepad2;
        return (
          <a
            key={p.id}
            href={"/videozapisi?k=" + encodeURIComponent(p.title)}
            className="tile"
          >
            <img src={"/" + p.extra.image + ".webp"} alt="" />
            <strong>
              <Icon />
              {p.title}
              <ChevronRight />
            </strong>
          </a>
        );
      })}
    </div>
  );
  const cards = (items: any[]) =>
    items.length ? (
      <div className="tiles">
        {items.map((v) => (
          <a className="video" href={watch(v.yt)} key={v.yt}>
            <img
              src={"https://i.ytimg.com/vi/" + v.yt + "/hqdefault.jpg"}
              alt=""
            />
            <b>{v.title}</b>
            <small>{v.category}</small>
          </a>
        ))}
      </div>
    ) : (
      <p>
        Nema dostupnih videozapisa.{" "}
        <a href={youtube + "/videos"}>Posjeti kanal na YouTubeu →</a>
      </p>
    );
  const mine = (k: string, id: string) =>
    actions.find((a: any) => a.kind === k && a.target === id && a.mine);
  const count = (id: string, i?: number) =>
    actions.filter(
      (a: any) => a.target === id && (i === undefined || a.choice === i),
    ).length;
  const react = (op: string, id: string) =>
    me ? (
      <Form
        className="inline"
        op={op}
        data={{ parent: id, yt: id, remove: !!mine(op, id) }}
        label={
          op === "like" ? (
            <>
              <ThumbsUp
                size={16}
                fill={mine(op, id) ? "currentColor" : "none"}
              />
              {count(id)}
            </>
          ) : (
            <>
              <Heart size={16} fill={mine(op, id) ? "currentColor" : "none"} />
              Omiljeni
            </>
          )
        }
      />
    ) : (
      login
    );
  const compose = (op: string, id?: string) =>
    me ? (
      <Form
        op={op}
        label={op === "report" ? "Prijavi" : "Objavi"}
        data={{ parent: id, yt: id }}
      >
        {["topic", "suggest"].includes(op) && (
          <Field
            name="title"
            label={op === "topic" ? "Naslov teme" : "Naziv igre"}
          />
        )}
        {op === "topic" && (
          <select name="category">
            {["Općenito", ...cats.map((c: any) => c.title)].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
        <Field
          name="body"
          type="area"
          label={op === "report" ? "Razlog prijave" : "Poruka"}
        />
      </Form>
    ) : (
      login
    );
  function entry(p: any) {
    return (
      <article key={p.id}>
        <div className="row">
          {p.avatar && (
            <img
              className="avatar"
              alt=""
              referrerPolicy="no-referrer"
              src={p.avatar}
            />
          )}
          <small>
            {p.author} · {date(p.published)}
          </small>
        </div>
        <h3>{p.title}</h3>
        <p>{p.body}</p>
        {p.kind === "comment" && react("like", p.id)}
        {me && (
          <details>
            <summary>Prijavi sadržaj</summary>
            {compose("report", p.id)}
          </details>
        )}
        {p.kind === "topic" && (
          <details>
            <summary>
              Odgovori (
              {list("reply").filter((r: any) => r.parent === p.id).length})
            </summary>
            {list("reply")
              .filter((r: any) => r.parent === p.id)
              .map(entry)}
            {compose("reply", p.id)}
          </details>
        )}
      </article>
    );
  }
  const playlist = (
    <>
      {play || consent ? (
        <iframe
          title="Videozapisi kanala"
          allowFullScreen
          className="w-full aspect-video"
          src={
            "https://www.youtube-nocookie.com/embed/videoseries?list=UU" +
            channel.slice(2)
          }
        />
      ) : (
        <button className="btn secondary" onClick={() => start(true)}>
          <YT />
          Učitaj YouTube playlistu
        </button>
      )}
    </>
  );
  const poll = (p: any) => (
    <article key={p.id}>
      <h3>{p.title}</h3>
      {p.extra.options.map((o: string, i: number) => (
        <div className="row" key={i}>
          {me && !mine("vote", p.id) ? (
            <Form op="vote" data={{ parent: p.id, choice: i }} label={o} />
          ) : (
            o
          )}
          <b>{count(p.id, i)} glasova</b>
        </div>
      ))}
      {!me && login}
    </article>
  );
  const news = (k: string) =>
    list(k).length ? (
      list(k)
        .sort((a: any, b: any) =>
          k === "schedule"
            ? Date.parse(a.published) - Date.parse(b.published)
            : 0,
        )
        .map((p: any) => (
          <article key={p.id}>
            <small>{date(p.published)} · Zagreb</small>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
          </article>
        ))
    ) : (
      <p>
        {k === "schedule"
          ? "Još nema zakazanih videozapisa."
          : "Još nema objavljenih novosti."}
      </p>
    );
  const selected = videos.find((v: any) => v.yt === query.v);
  const featured = videos.filter((v: any) => v.featured);
  const latest = featured.length ? featured : videos;
  const socialLinks = (
    <div className="row">
      {Object.entries({
        YouTube: youtube,
        Instagram: social.instagram,
        Facebook: social.facebook,
        TikTok: social.tiktok,
      }).map(([k, v]) =>
        v ? (
          <a key={k} href={v}>
            {k}
          </a>
        ) : null,
      )}
    </div>
  );
  function content() {
    switch (page) {
      case "videozapisi":
        return selected ? (
          <>
            <h3>{selected.title}</h3>
            {play || consent ? (
              <iframe
                className="w-full aspect-video"
                allowFullScreen
                allow="autoplay; encrypted-media"
                src={
                  "https://www.youtube-nocookie.com/embed/" +
                  selected.yt +
                  "?autoplay=1"
                }
              />
            ) : (
              <button className="btn" onClick={() => start(true)}>
                Učitaj YouTube player
              </button>
            )}
            <p>{selected.body}</p>
            {react("favorite", selected.yt)}
            <h2>Komentari</h2>
            {compose("comment", selected.yt)}
            {list("comment")
              .filter((p: any) => p.yt === selected.yt)
              .map(entry)}
          </>
        ) : (
          <>
            <div className="row">
              <input
                aria-label="Pretraži videozapise"
                type="search"
                placeholder="Pretraži videozapise…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Kategorija"
                value={cat}
                onChange={(e) => setCat(e.target.value)}
              >
                <option value="">Sve kategorije</option>
                {cats.map((p: any) => (
                  <option key={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
            {cards(
              videos.filter(
                (v: any) =>
                  (!cat || v.category === cat) &&
                  v.title.toLowerCase().includes(search.toLowerCase()),
              ),
            )}
            {!videos.length && playlist}
            {!videos.length && (
              <a
                className="btn"
                href={
                  youtube + "/search?query=" + encodeURIComponent(search || cat)
                }
              >
                Pretraži kanal
              </a>
            )}
          </>
        );
      case "kategorije":
        return categories;
      case "novosti":
        return news("news");
      case "raspored":
        return news("schedule");
      case "zajednica":
        return (
          <>
            <h2>Forum</h2>
            <details>
              <summary>Pokreni temu</summary>
              {compose("topic")}
            </details>
            {[
              "Općenito",
              ...new Set<string>(
                [...cats, ...list("topic")]
                  .map((p: any) => p.category || p.title)
                  .filter((k: string) => k !== "Općenito"),
              ),
            ].map((k) => (
              <details key={k}>
                <summary>{k}</summary>
                {list("topic")
                  .filter((p: any) => p.category === k)
                  .map(entry)}
              </details>
            ))}
            <h2>Predloži igru za snimanje</h2>
            {compose("suggest")}
            {list("suggest").map(entry)}
            <h2>Ankete</h2>
            {list("poll").length ? (
              list("poll").map(poll)
            ) : (
              <p>Trenutno nema anketa.</p>
            )}
          </>
        );
      case "o-meni":
        return (
          <>
            <p>
              {config?.body ||
                "Bok, ja sam NiksXP! Na kanalu @the.gamehr dijelim svoje gaming avanture na hrvatskom. Imaš igru koju želiš vidjeti na kanalu? Predloži je u zajednici."}
            </p>
            {socialLinks}
            {subscribe}
          </>
        );
      case "kontakt":
        return (
          <Form op="contact" label="Pošalji">
            <Field name="email" type="email" label="Tvoj e-mail" />
            <Field name="title" label="Predmet" maxLength={60} />
            <Field name="body" label="Poruka" type="area" />
          </Form>
        );
      case "admin":
        return <Admin {...props} />;
      case "privatnost":
        return (
          <>
            <p>
              NiksXP koristi Supabase za prijavu, profil i objave, Vercel za
              hosting te Resend za e-poštu. Ime i e-mail služe upravljanju
              računom. Uz objave su javni korisničko ime i slika. Udaljene slike
              prosljeđuju IP adresu svojem pružatelju.
            </p>
            <p>
              Obavijesti šaljemo uz privolu koju možeš povući u profilu ili
              putem poruke. Brisanjem računa uklanjaš profil i svoje objave. Za
              pristup, ispravak ili brisanje podataka koristi{" "}
              <a href="/kontakt">kontakt</a>. Imaš pravo pritužbe AZOP-u.
            </p>
          </>
        );
      case "uvjeti":
        return (
          <p>
            Koristi vlastite podatke i objavljuj samo sadržaj za koji imaš
            prava. Zabranjeni su spam, prijetnje i vrijeđanje. Administratori
            mogu ukloniti objave i blokirati račune. Na YouTube sadržaj
            primjenjuju se i uvjeti YouTubea.
          </p>
        );
      case "kolacici":
        return (
          <>
            <p>
              Nužni kolačići održavaju prijavu. Neobavezni sadržaj omogućuje
              automatsko učitavanje YouTube playera i Google oglasa koji mogu
              koristiti kolačiće. Odabir čuvamo na ovom uređaju.
            </p>
            <button
              className="btn"
              onClick={() => {
                localStorage.setItem("external", consent ? "no" : "yes");
                location.reload();
              }}
            >
              {consent ? "Isključi neobavezne" : "Dopusti neobavezne"}
            </button>
          </>
        );
      default:
        return (
          <>
            <Account {...props} />
            {page === "profil" && (
              <>
                <h2>Omiljeni videozapisi</h2>
                {cards(videos.filter((v: any) => mine("favorite", v.yt)))}
              </>
            )}
          </>
        );
    }
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          {brand}
          <nav className={open ? "show" : ""}>
            {Object.entries(nav).map(([k, v]) => (
              <a key={k} className={page === k ? "active" : ""} href={"/" + k}>
                {v}
              </a>
            ))}
          </nav>
          <div className="tools">
            <a aria-label="Pretraži" href="/videozapisi">
              <Search size={21} />
            </a>
            <a className="account" href={me ? "/profil" : "/prijava"}>
              <UserRound size={17} />
              {me ? "Profil" : "Prijava"}
            </a>
            <button aria-label="Izbornik" onClick={() => toggle(!open)}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {!page ? (
        <main>
          <section className="hero">
            <div className="wrap">
              <div className="tag">
                <i />
                NIKSXP GAMING
              </div>
              <h1>
                Svaka igra.
                <br />
                <span>Nova avantura.</span>
              </h1>
              <p>Gameplay, izazovi i gaming novosti na jednom mjestu.</p>
              <div className="row">
                <a
                  className="btn"
                  href={
                    featured.length ? watch(featured[0].yt) : "/videozapisi"
                  }
                >
                  <Play size={18} fill="currentColor" />
                  Gledaj videozapise
                </a>
                {subscribe}
              </div>
            </div>
          </section>
          <div className="wrap home">
            {latest.length > 0 && (
              <section>
                {heading(
                  Play,
                  featured.length
                    ? "Istaknuti videozapisi"
                    : "Novi videozapisi",
                  "/videozapisi",
                )}
                {cards(latest.slice(0, 4))}
              </section>
            )}
            <section>
              {heading(Gamepad2, "Kategorije igara", "/kategorije")}
              {categories}
            </section>
            <div className="grid md:grid-cols-2 gap-10">
              {list("news").length > 0 && (
                <section>
                  {heading(Newspaper, "Gaming novosti", "/novosti")}
                  {news("news")}
                </section>
              )}
              {list("schedule").length > 0 && (
                <section>
                  {heading(CalendarDays, "Raspored", "/raspored")}
                  {news("schedule")}
                </section>
              )}
            </div>
            <a href="/zajednica" className="banner">
              <Users />
              <h2>Pridruži se zajednici</h2>
              <ArrowRight />
            </a>
          </div>
        </main>
      ) : (
        <main className="wrap inner">
          <h1>{(pages as any)[page]}</h1>
          {content()}
        </main>
      )}
      <footer>
        <div className="wrap">
          {brand}
          {socialLinks}
          <div className="row">
            <a href="/privatnost">Privatnost</a>
            <a href="/uvjeti">Uvjeti korištenja</a>
            <a href="/kolacici">Postavke kolačića</a>
          </div>
        </div>
      </footer>
    </>
  );
}
