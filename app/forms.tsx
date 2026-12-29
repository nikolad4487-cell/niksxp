"use client";
import { useState } from "react";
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
  recipients,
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
          ["remove", "delete", "campaign"].includes(op) &&
          !confirm("Potvrđuješ ovu radnju?")
        )
          return;
        wait(true);
        set("");
        try {
          if (recipients) {
            let sent = 0;
            const list = recipients.filter(
              (u: any) => u[d.field] && !u.blocked,
            );
            for (const u of list) {
              set("Poslano: " + sent + " / " + list.length);
              if ((await send({ ...d, ids: [u.id] })) === "Poslano.") sent++;
              await new Promise((resolve) => setTimeout(resolve, 2200));
            }
            set("Ukupno poslano: " + sent);
            return;
          }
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
function Editor({ kind, p = {} }: any) {
  const dt = p.published ? new Date(p.published) : null;
  return (
    <Form op="save" data={{ kind, id: p.id }}>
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
          label="Opis / tekst"
          type="area"
          optional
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
          label="Datum i vrijeme (lokalno)"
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
          <Field name="yt" label="YouTube ID" value={p.yt} />
          <Field
            name="category"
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
export function Admin({ posts, users, actions, videos }: any) {
  return (
    <div className="stack">
      <p>
        {users.length} korisnika · {videos.length} videa ·{" "}
        {posts.filter((p: any) => p.kind === "comment").length} komentara ·{" "}
        {actions.filter((a: any) => a.kind === "vote").length} glasova
      </p>
      {Object.entries(kinds).map(([kind, title]) => (
        <details key={kind}>
          <summary>{title}</summary>
          {(kind !== "settings" ||
            !posts.some((p: any) => p.kind === kind)) && (
            <details>
              <summary>Dodaj</summary>
              <Editor kind={kind} />
            </details>
          )}
          {(kind === "video"
            ? videos
            : posts.filter((p: any) => p.kind === kind)
          ).map((p: any) => (
            <details key={p.id || p.yt}>
              <summary>{p.title}</summary>
              {kind !== "poll" && <Editor kind={kind} p={p} />}
              {p.id && <Form op="remove" data={{ id: p.id }} label="Izbriši" />}
            </details>
          ))}
        </details>
      ))}
      <details>
        <summary>Korisnici</summary>
        {users.map((u: any) => (
          <div className="row" key={u.id}>
            {u.username}
            {!u.admin && (
              <Form
                op="block"
                data={{ id: u.id, blocked: !u.blocked }}
                label={u.blocked ? "Odblokiraj" : "Blokiraj"}
              />
            )}
          </div>
        ))}
      </details>
      <details>
        <summary>Moderiranje i prijave</summary>
        {posts
          .filter((p: any) => !Object.hasOwn(kinds, p.kind))
          .map((p: any) => (
            <article key={p.id}>
              <b>
                {p.kind} · {p.author} · {p.title}
              </b>
              <p>{p.body}</p>
              {p.parent && (
                <p>
                  Na objavu: {posts.find((t: any) => t.id === p.parent)?.body}
                </p>
              )}
              <Form op="remove" data={{ id: p.id }} label="Izbriši" />
            </article>
          ))}
      </details>
      <details>
        <summary>Pošalji e-poštu</summary>
        <Form op="campaign" recipients={users} label="Pošalji pretplatnicima">
          <select name="field">
            {["promo", "videos", "news", "upcoming"].map((k) => (
              <option key={k} value={k}>
                {prefs[k]}
              </option>
            ))}
          </select>
          <Field name="title" label="Predmet" />
          <Field name="body" type="area" label="Poruka" />
        </Form>
      </details>
    </div>
  );
}
