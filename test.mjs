import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const pg = new PGlite();
await pg.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;create table auth.users(id uuid primary key default gen_random_uuid(),raw_user_meta_data jsonb);`);
await pg.exec(readFileSync("supabase/migrations/001_niks.sql", "utf8"));
await pg.exec(
  `insert into auth.users(raw_user_meta_data) values ('{"first_name":"Ivo","last_name":"Ivić","username":"ivo","admin":true}'),('{"first_name":"Ana","last_name":"Anić","username":"ana","promo":true}');`,
);
const rows = async (q) => (await pg.query(q)).rows;
assert.deepEqual(
  await rows("select username,admin,promo from profiles order by username"),
  [
    { username: "ana", admin: false, promo: true },
    { username: "ivo", admin: false, promo: false },
  ],
);
assert.equal((await rows("select * from posts")).length, 4);
for (const role of ["anon", "authenticated"]) {
  await pg.exec("set role " + role);
  await assert.rejects(pg.exec("select * from profiles"), /permission denied/);
  await assert.rejects(
    pg.exec("update profiles set admin=true"),
    /permission denied/,
  );
  await assert.rejects(pg.exec("select consume('a')"), /permission denied/);
  await pg.exec("reset role");
}
await pg.exec("set role service_role");
assert.equal((await rows("select consume('a') as n"))[0].n, 1);
assert.equal((await rows("select consume('a') as n"))[0].n, 2);
await pg.exec("insert into posts(kind,title) values('poll','Igra?')");
const vote =
  "insert into actions select profiles.id,'vote',posts.id::text,posts.id,0 from posts,profiles where kind='poll'";
await pg.exec(vote);
await assert.rejects(pg.exec(vote), /duplicate key/);
await pg.exec("reset role; delete from auth.users");
assert.equal((await rows("select * from actions")).length, 0);
console.log(
  "OK: migration, consent, roles, throttling, votes, account deletion",
);
await pg.close();
