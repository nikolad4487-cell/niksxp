"use client";
import { useState } from "react";
import { cover, normalize, stamp, Empty } from "./discover";
import {
  LayoutDashboard,
  FileText,
  Play,
  Newspaper,
  Gamepad2,
  CalendarDays,
  ChartNoAxesColumn,
  Settings,
  Users,
  Shield,
  Mail,
  Plus,
  ChevronRight,
  MessageSquare,
  ArrowLeft,
  Trash2,
  Search,
} from "lucide-react";
import { prefs, kinds } from "./shared";
export async function send(data: any) {
  const r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const { message } = await r.json();
  if (!r.ok) throw Error(message);
  return message;
}
export function Form({
  op,
  data,
  children,
  label = "Spremi",
  to,
  className = "",
}: any) {
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        if (e.currentTarget.querySelector("input[type=file]:disabled")) {
          set("Pričekaj da se slika obradi.");
          return;
        }
        const d: any = {
          ...Object.fromEntries(new FormData(e.currentTarget)),
          ...data,
          op,
        };
        if (d.published) d.published = new Date(d.published).toISOString();
        if (
          ["remove", "delete"].includes(op) &&
          !confirm("Potvrđuješ ovu radnju?")
        )
          return;
        wait(true);
        set("");
        try {
          const message = await send(d);
          if (to) location.assign(to);
          else if (
            ["signup", "contact", "reset", "unsubscribe", "profile"].includes(
              op,
            )
          )
            set(message);
          else location.reload();
        } catch (err: any) {
          set((old) => old + " " + err.message);
        } finally {
          wait(false);
        }
      }}
    >
      {children}
      <button disabled={busy} className="btn">
        {busy ? "Obrada…" : label}
      </button>
      {msg && <small role="status">{msg}</small>}
    </form>
  );
}
export function Field({
  name,
  label,
  type = "text",
  value,
  optional,
  ...rest
}: any) {
  const props = { name, defaultValue: value, required: !optional, ...rest };
  return (
    <label>
      {label}
      {type === "area" ? (
        <textarea {...props} />
      ) : (
        <input type={type} {...props} />
      )}
    </label>
  );
}
function Avatar({ initial }: { initial: string }) {
  const [image, setImage] = useState<string | undefined>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const src = image ?? initial;
  return (
    <fieldset className="grid gap-3">
      <legend>Profilna slika</legend>
      {src && (
        <img
          src={src}
          alt="Pregled profilne slike"
          referrerPolicy="no-referrer"
          className="size-24 rounded-full object-cover"
        />
      )}
      <label className="cursor-pointer">
        Odaberi sliku s uređaja (JPG, PNG ili WebP, do 10 MB)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={loading}
          className="max-w-full file:cursor-pointer file:text-cyan-300 file:mr-3"
          onChange={async (e) => {
            const input = e.currentTarget,
              file = input.files?.[0];
            if (!file) return;
            input.value = "";
            setError("");
            setLoading(true);
            try {
              if (
                file.size > 10 * 1024 * 1024 ||
                !["image/jpeg", "image/webp", "image/png"].includes(file.type)
              )
                throw Error();
              const bitmap = await createImageBitmap(file);
              const canvas = document.createElement("canvas");
              canvas.width = canvas.height = 256;
              const size = Math.min(bitmap.width, bitmap.height);
              canvas
                .getContext("2d")!
                .drawImage(
                  bitmap,
                  (bitmap.width - size) / 2,
                  (bitmap.height - size) / 2,
                  size,
                  size,
                  0,
                  0,
                  256,
                  256,
                );
              bitmap.close();
              setImage(canvas.toDataURL("image/jpeg", 0.9));
            } catch {
              setError(
                "Slika se ne može učitati. Odaberi JPG, PNG ili WebP do 10 MB.",
              );
            } finally {
              setLoading(false);
            }
          }}
        />
      </label>
      {loading && <small>Obrada slike…</small>}
      {error && <small role="alert">{error}</small>}
      {image !== undefined && (
        <input type="hidden" name="avatar" value={image} />
      )}
      {src && (
        <button
          type="button"
          disabled={loading}
          className="w-fit"
          onClick={() => {
            setImage("");
            setError("");
          }}
        >
          Ukloni sliku
        </button>
      )}
    </fieldset>
  );
}
export function Account({ page, me, query }: any) {
  const register = page === "registracija",
    edit = page === "profil",
    login = page === "prijava";
  if (page === "odjava")
    return (
      <Form
        op="unsubscribe"
        data={{ token: query.token }}
        label="Odjavi sve obavijesti"
      />
    );
  if (page === "obnova")
    return (
      <Form op="password" to="/profil">
        <Field
          type="password"
          name="password"
          label="Nova lozinka"
          minLength={8}
        />
      </Form>
    );
  return (
    <div className="stack">
      {query.greska && <p>Poveznica je istekla ili nije valjana.</p>}
      <Form
        op={edit ? "profile" : register ? "signup" : login ? "login" : "reset"}
        label={
          edit
            ? "Spremi profil"
            : register
              ? "Registriraj se"
              : login
                ? "Prijavi se"
                : "Pošalji poveznicu"
        }
        to={login ? "/profil" : ""}
      >
        {(register || edit) && (
          <>
            <Field name="first_name" label="Ime" value={me?.first_name} />
            <Field name="last_name" label="Prezime" value={me?.last_name} />
            <Field
              name="username"
              label="Korisničko ime (3–24 mala slova bez kvačica, brojevi ili _)"
              pattern="[a-z0-9_]{3,24}"
              value={me?.username}
            />
          </>
        )}
        {edit ? (
          <>
            <p>{me.email}</p>
            <Avatar initial={me.avatar} />
          </>
        ) : (
          <Field name="email" label="E-mail" type="email" />
        )}
        {(register || login) && (
          <Field
            type="password"
            name="password"
            label="Lozinka (najmanje 8 znakova)"
            minLength={8}
          />
        )}
        {Object.entries(prefs).map(
          ([k, v]) =>
            (edit || (register && k === "promo")) && (
              <label key={k}>
                <input type="checkbox" name={k} defaultChecked={!!me?.[k]} />
                {register ? "Želim primati promotivne obavijesti e-mailom." : v}
              </label>
            ),
        )}
      </Form>
      {login && (
        <>
          <a href="/registracija">Izradi račun</a>
          <a href="/reset">Zaboravljena lozinka?</a>
        </>
      )}
      {edit && (
        <>
          <div className="row">
            {me.admin && <a href="/admin">Administracija</a>}
            <Form op="logout" label="Odjava" to="/" />
          </div>
          <details>
            <summary>Brisanje računa</summary>
            <Form op="delete" label="Trajno izbriši račun" to="/">
              <Field name="confirm" label="Za potvrdu upiši korisničko ime" />
            </Form>
          </details>
        </>
      )}
    </div>
  );
}
function Editor({ kind, p = {}, cats = [] }: any) {
  const story = kind === "article" || kind === "news";
  const [image, setImage] = useState(p.extra?.image ?? 4);
  const [src, setSrc] = useState(p.extra?.cover || "");
  const dt = p.published ? new Date(p.published) : null;
  return (
    <Form
      className="editor"
      op="save"
      data={{ kind, id: p.id }}
      to={"/admin?tab=" + kind}
      label={p.id ? "Spremi promjene" : story ? "Objavi / zakaži" : "Spremi"}
    >
      {story && (
        <div className="covers">
          <img
            alt="Pregled naslovnice"
            src={cover({ extra: { image, cover: src } })}
          />
          <div className="row">
            {[0, 1, 2, 3, 4].map((i) => (
              <button
                type="button"
                aria-label={"Slika " + (i + 1)}
                key={i}
                aria-pressed={!src && image === i}
                onClick={() => {
                  setImage(i);
                  setSrc("");
                }}
              >
                <img src={cover({ extra: { image: i } })} alt="" />
              </button>
            ))}
          </div>
          <input type="hidden" name="image" value={image} />
          <label>
            Ili dodaj poveznicu na sliku (HTTPS)
            <input
              type="url"
              pattern="https://.*"
              value={src}
              name="cover"
              onChange={(e) => setSrc(e.target.value)}
            />
          </label>
        </div>
      )}
      <Field
        name="title"
        label={kind === "settings" ? "Naziv stranice" : "Naslov"}
        value={p.title}
      />
      {kind === "category" ? (
        <Field
          name="image"
          type="number"
          min={0}
          max={3}
          label="Slika 0–3"
          value={p.extra?.image ?? 0}
        />
      ) : kind === "poll" ? (
        <Field type="area" name="options" label="Odgovori (svaki u novi red)" />
      ) : (
        <Field
          name="body"
          label={story ? "Tekst objave" : "Opis / tekst"}
          type="area"
          optional={kind !== "article"}
          value={p.body}
        />
      )}
      {kind === "settings" ? (
        ["logo", "instagram", "facebook", "tiktok"].map((name) => (
          <Field
            key={name}
            name={name}
            label={name + " (HTTPS)"}
            type="url"
            optional
            value={p.extra?.[name]}
          />
        ))
      ) : (
        <Field
          type="datetime-local"
          optional={kind !== "schedule"}
          name="published"
          label={
            story
              ? "Vrijeme objave (ostavi prazno za odmah)"
              : "Datum i vrijeme (lokalno)"
          }
          value={
            dt
              ? new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 16)
              : ""
          }
        />
      )}
      {kind === "video" && (
        <>
          <datalist id="cats">
            {cats.map((c: any) => (
              <option value={c.title} key={c.id} />
            ))}
          </datalist>
          <Field name="yt" label="YouTube ID" value={p.yt} />
          <Field
            name="category"
            list="cats"
            label="Naziv kategorije"
            optional
            value={p.category}
          />
          <label>
            <input
              type="checkbox"
              name="featured"
              defaultChecked={p.featured}
            />
            Istakni
          </label>
        </>
      )}
    </Form>
  );
}
const sections: Record<string, string> = {
  overview: "Pregled",
  ...kinds,
  users: "Korisnici",
  moderation: "Moderiranje",
  mail: "E-pošta",
};
const icons: Record<string, any> = {
  overview: LayoutDashboard,
  article: FileText,
  video: Play,
  category: Gamepad2,
  news: Newspaper,
  schedule: CalendarDays,
  poll: ChartNoAxesColumn,
  settings: Settings,
  users: Users,
  moderation: Shield,
  mail: Mail,
};
const community: Record<string, string> = {
  topic: "Tema",
  reply: "Odgovor",
  report: "Prijava",
  comment: "Komentar",
  suggest: "Prijedlog",
};
export function Admin({ posts, users, actions, videos, query, me }: any) {
  const tab = Object.hasOwn(sections, query.tab) ? query.tab : "overview";
  const [term, search] = useState("");
  const ordered = [...posts].sort(
    (a, b) => Date.parse(b.published) - Date.parse(a.published),
  );
  const by = (kind: string) => ordered.filter((p) => p.kind === kind);
  const editable = Object.hasOwn(kinds, tab);
  const rows =
    tab === "video"
      ? videos
      : tab === "users"
        ? users
        : tab === "moderation"
          ? ordered.filter((p) => community[p.kind])
          : by(tab);
  const selected =
    tab === "settings"
      ? rows[0]
      : rows.find((p: any) => (p.id || p.yt) === query.edit && query.edit);
  const editing =
    editable && (selected || query.new === "1" || tab === "settings");
  const goto = (k: string) => "/admin?tab=" + k;
  const matched = rows.filter((p: any) =>
    normalize(
      [p.username, p.title, p.author, p.body, community[p.kind]].join(" "),
    ).includes(normalize(term)),
  );
  const metrics = [
    ["Korisnici", users.length, Users, "users"],
    ["Videozapisi", videos.length, Play, "video"],
    ["Objave", by("article").length, FileText, "article"],
    ["Komentari", by("comment").length, MessageSquare, "moderation"],
  ];
  const reports = by("report").length;
  function item(p: any) {
    const type = community[p.kind] ? "moderation" : p.kind || "video";
    const Icon = icons[type];
    return (
      <a
        className="record"
        key={p.id || p.yt}
        href={
          goto(type) +
          (type === "moderation" ? "#r" + p.id : "&edit=" + (p.id || p.yt))
        }
      >
        {["article", "news"].includes(type) ? (
          <img src={cover(p)} alt="" />
        ) : type === "video" ? (
          <img src={"https://i.ytimg.com/vi/" + p.yt + "/default.jpg"} alt="" />
        ) : (
          <Icon />
        )}
        <div>
          <b>{p.title || p.body}</b>
          <span>
            {community[p.kind] || sections[type]} · {stamp(p.published)}
          </span>
        </div>
        <small>
          {Date.parse(p.published) > Date.now()
            ? "Zakazano"
            : p.id
              ? "Objavljeno"
              : "YouTube"}
        </small>
        <ChevronRight size={17} />
      </a>
    );
  }
  return (
    <div className="studio">
      <aside>
        <div className="identity">
          {me.avatar ? (
            <img className="avatar" alt="" src={me.avatar} />
          ) : (
            <Shield />
          )}
          <div>
            <b>{me.username}</b>
            <small>Administrator</small>
          </div>
        </div>
        {Object.entries(sections).map(([k, label]) => {
          const Icon = icons[k];
          return (
            <a
              key={k}
              href={goto(k)}
              aria-current={tab === k ? "page" : undefined}
            >
              <Icon />
              {label}
              {k === "moderation" && reports > 0 && <em>{reports}</em>}
            </a>
          );
        })}
      </aside>
      <section>
        <div className="toolbar">
          <div>
            <small>NIKSXP / ADMINISTRACIJA</small>
            <h1>
              {editing && tab !== "settings"
                ? (selected ? "Uredi" : "Dodaj") + " · "
                : ""}
              {sections[tab]}
            </h1>
          </div>
          {editing && tab !== "settings" ? (
            <a href={goto(tab)}>
              <ArrowLeft size={16} /> Natrag
            </a>
          ) : (
            (tab === "overview" || (editable && !editing)) && (
              <a
                className="btn"
                href={goto(tab === "overview" ? "article" : tab) + "&new=1"}
              >
                <Plus size={18} />
                {tab === "overview" || tab === "article"
                  ? "Nova objava"
                  : "Dodaj"}
              </a>
            )
          )}
        </div>
        {tab === "overview" ? (
          <>
            <div className="metrics">
              {metrics.map(([label, n, Icon, key]: any) => (
                <a key={key} href={goto(key)}>
                  <Icon />
                  <strong>{n}</strong>
                  {label}
                </a>
              ))}
            </div>
            <div className="overview">
              <div className="panel">
                <h2>Nedavni sadržaj</h2>
                {ordered
                  .filter(
                    (p) => !["category", "settings", "report"].includes(p.kind),
                  )
                  .slice(0, 7)
                  .map(item)}
                {!ordered.some(
                  (p) => !["category", "settings", "report"].includes(p.kind),
                ) && (
                  <Empty text="Ovdje će se prikazati nove objave i aktivnost zajednice." />
                )}
              </div>
              <div className="stack">
                <div className="panel">
                  <h2>Brze radnje</h2>
                  {["video", "news", "schedule", "poll"].map((k) => {
                    const Icon = icons[k];
                    return (
                      <a className="quick" key={k} href={goto(k) + "&new=1"}>
                        <Icon />
                        {sections[k]}
                        <Plus />
                      </a>
                    );
                  })}
                </div>
                <div className="panel">
                  <h2>Zajednica</h2>
                  {[
                    ["Prijave", reports],
                    ["Teme", by("topic").length],
                    [
                      "Glasovi",
                      actions.filter((a: any) => a.kind === "vote").length,
                    ],
                    [
                      "Pretplatnici na promocije",
                      users.filter((u: any) => u.promo && !u.blocked).length,
                    ],
                  ].map(([label, n]) => (
                    <div className="quick" key={label}>
                      {label}
                      <b>{n}</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : tab === "mail" ? (
          <div className="panel">
            <Campaign users={users} />
          </div>
        ) : editing ? (
          <div className="panel">
            {tab === "poll" && selected ? (
              <>
                <h3>{selected.title}</h3>
                {selected.extra.options.map((o: string, i: number) => (
                  <p key={i}>
                    {o} ·{" "}
                    {
                      actions.filter(
                        (a: any) => a.target === selected.id && a.choice === i,
                      ).length
                    }
                  </p>
                ))}
              </>
            ) : (
              <Editor kind={tab} p={selected} cats={by("category")} />
            )}
            {selected?.id && (
              <Form
                className="danger"
                op="remove"
                to={goto(tab)}
                data={{ id: selected.id }}
                label={
                  <>
                    <Trash2 size={16} /> Izbriši
                  </>
                }
              />
            )}
          </div>
        ) : (
          <div className="panel">
            <label className="filter">
              <Search size={18} />
              <input
                type="search"
                placeholder="Pretraži…"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
              <small>{matched.length}</small>
            </label>
            {!matched.length && (
              <Empty text={term ? "Nema rezultata." : "Još nema zapisa."} />
            )}
            {matched.map((p: any) =>
              tab === "users" ? (
                <div className="record" key={p.id}>
                  <Users />
                  <div>
                    <b>{p.username}</b>
                    <span>
                      {p.admin
                        ? "Administrator"
                        : p.blocked
                          ? "Blokiran"
                          : "Član"}
                    </span>
                  </div>
                  {!p.admin && (
                    <Form
                      op="block"
                      data={{ id: p.id, blocked: !p.blocked }}
                      label={p.blocked ? "Odblokiraj" : "Blokiraj"}
                    />
                  )}
                </div>
              ) : tab === "moderation" ? (
                <article id={"r" + p.id} key={p.id}>
                  <small>
                    {community[p.kind]} · {p.author} · {stamp(p.published)}
                  </small>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                  {p.parent && (
                    <p>
                      Na objavu:{" "}
                      {posts.find((t: any) => t.id === p.parent)?.body}
                    </p>
                  )}
                  <Form
                    className="danger"
                    op="remove"
                    data={{ id: p.id }}
                    label="Izbriši"
                  />
                </article>
              ) : (
                item(p)
              ),
            )}
          </div>
        )}
      </section>
    </div>
  );
}

type Subscriber = {
  id: string;
  blocked: boolean;
  videos: boolean;
  news: boolean;
  upcoming: boolean;
  promo: boolean;
};
const topics = ["promo", "videos", "news", "upcoming"] as const;
function Campaign({ users }: { users: Subscriber[] }) {
  const [field, choose] = useState<(typeof topics)[number]>("promo");
  const [busy, wait] = useState(false);
  const [status, report] = useState("");
  const subscribers = (key: (typeof topics)[number]) =>
    users.filter((u) => u[key] && !u.blocked);
  const list = subscribers(field);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || !list.length) return;
        const data = Object.fromEntries(new FormData(e.currentTarget));
        if (
          !confirm(
            "Poslati poruku za „" +
              prefs[field] +
              "”? Broj pretplatnika prije provjere adresa: " +
              list.length,
          )
        )
          return;
        wait(true);
        let sent = 0,
          skipped = 0;
        const summary = () =>
          "Resend prihvatio: " + sent + " · Preskočeno: " + skipped;
        try {
          for (const [index, u] of list.entries()) {
            if (index)
              await new Promise((resolve) => setTimeout(resolve, 2200));
            report(
              "Obrada " + (index + 1) + " / " + list.length + " · " + summary(),
            );
            const result = await send({
              ...data,
              op: "campaign",
              field,
              ids: [u.id],
            });
            if (result === "Poslano.") sent++;
            else skipped++;
          }
          report(
            summary() +
              (skipped
                ? " · Preskočeni računi nemaju potvrđenu adresu ili više ne ispunjavaju uvjete za slanje."
                : ""),
          );
        } catch (err) {
          report(
            summary() +
              " · Slanje prekinuto. " +
              (err instanceof Error
                ? err.message
                : "Provjeri Resend prije ponovnog slanja."),
          );
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        Vrsta poruke
        <select
          name="field"
          disabled={busy}
          value={field}
          onChange={(e) => {
            choose(e.target.value as typeof field);
            report("");
          }}
        >
          {topics.map((k) => (
            <option key={k} value={k}>
              {prefs[k]} ({subscribers(k).length})
            </option>
          ))}
        </select>
      </label>
      <div aria-live="polite">
        {list.length ? (
          <p>
            Pretplatnici: {list.length}. Prije slanja provjeravamo privolu i
            potvrdu e-mail adrese.
          </p>
        ) : (
          <p>
            Za „{prefs[field]}” nema aktivnih pretplatnika. Korisnici ovu vrstu
            obavijesti mogu uključiti u{" "}
            <a href="/profil" target="_blank" rel="noopener">
              profilu
            </a>
            .
          </p>
        )}
      </div>
      <Field name="title" label="Predmet" maxLength={120} disabled={busy} />
      <Field
        name="body"
        type="area"
        label="Poruka"
        maxLength={8000}
        disabled={busy}
      />
      <button
        className="btn disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={busy || !list.length}
      >
        {busy ? "Slanje…" : "Pošalji pretplatnicima"}
      </button>
      {status && <small role="status">{status}</small>}
    </form>
  );
}
