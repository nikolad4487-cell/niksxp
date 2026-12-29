# NiksXP · Svaka igra. Nova avantura.

Next.js 16 App Router, React, TypeScript, Tailwind CSS 4 i Supabase. Sučelje je na hrvatskom. Koristi Node.js 24 i npm. Za lokalni razvoj u postojećem repozitoriju pokreni

```sh
npm ci
cp -n .env.example .env.local
npm run dev
```

Otvori http://localhost:3000. Bez Supabasea možeš pregledati javne stranice, kategorije i dostupne YouTube podatke. Pisanje podataka tada vraća HTTP 503. Nakon uređivanja varijabli ponovno pokreni Next. Ne predaj .env.local u Git. Za produkciju postavi SITE_URL=https://niksxp.xyz bez završne kose crte. Za lokalni razvoj koristi točno http://localhost:3000 jer API provjerava Origin.

## 1. Supabase

1. Izradi zaseban projekt za svako okruženje i odaberi EU regiju. U SQL Editoru na praznom projektu jednom izvrši cijelu datoteku [001_niks.sql](supabase/migrations/001_niks.sql). Alternativno iz korijena izvrši `supabase login`, `supabase link --project-ref ID_PROJEKTA` i `supabase db push`. Nemoj koristiti oba postupka na istoj bazi.
2. U Project Settings pronađi Project URL i API Keys. Postavi SUPABASE_URL, SUPABASE_ANON_KEY (publishable ili anon) i SUPABASE_SERVICE_ROLE_KEY (secret ili service_role). Ključevi ostaju na poslužitelju. Nikad im nemoj dodati prefiks NEXT_PUBLIC_. Data API treba imati pristup shemi public. Zadani limit od 1000 redaka je dovoljan za stranice od 500 redaka.
3. U Authentication uključi prijave e-poštom i Confirm email. U URL Configuration postavi Site URL na istu vrijednost kao SITE_URL i dodaj odgovarajući /auth u Redirect URLs. Za lokalno testiranje koristi lokalnu adresu u razvojnom projektu.
4. U Authentication → Email Templates zamijeni Confirm signup sadržajem [confirmation.html](supabase/templates/confirmation.html), a Reset password sadržajem [recovery.html](supabase/templates/recovery.html). Postavi hrvatske predmete poruka. Predlošci šalju TokenHash na /auth, gdje poslužitelj provjerava jednokratni kod. Bez prilagođenih predložaka zadani linkovi mogu otvoriti pogrešnu stranicu.
5. Registriraj se kroz /registracija i potvrdi adresu. Nemoj otvarati korisnike bez metapodataka kroz konzolu. Okidač očekuje first_name, last_name i username. U SQL Editoru dodijeli prvu administratorsku ulogu preko provjerene adrese koju kontroliraš. Zamijeni adresu u primjeru.

```sql
update public.profiles p set admin = true
from auth.users u
where p.id = u.id and u.email_confirmed_at is not null
and lower(u.email) = lower('administrator@example.invalid')
returning p.username;
```

Provjeri da je vraćen upravo jedan očekivani račun. Za oduzimanje uloge ponovi s false. Uloge se ne čitaju iz metapodataka koje kontrolira klijent. Sve tablice koriste RLS sa zadanom zabranom i oduzetim pravima anon/authenticated. Ne stvaraj javne politike pisanja. Poslužitelj koristi service role tek iza provjere ulaza i ovlasti za zaštićene radnje. Blokiranje zaustavlja pristup aplikaciji, ali ne briše zapis iz Autha. Ograničenja učestalosti upotrebljavaju IP proslijeđen s Vercela i ID prijavljenog korisnika. Kod drugog hostinga postavi pouzdan proxy koji prepisuje zaglavlja i ograničava veličinu tijela.

## 2. Resend i privole

- Dodaj niksxp.xyz u Resend Domains. Prepiši ponuđene SPF i DKIM zapise u DNS, provjeri status Verified te postavi DMARC u skladu s postojećom e-poštom. Ne briši postojeće zapise za primanje pošte.
- Izradi ključ ograničen na slanje s potvrđene domene. Postavi RESEND_API_KEY, EMAIL_FROM (npr. NiksXP <info@niksxp.xyz>) i CONTACT_EMAIL na stvarni sandučić za primanje kontakata.
- Za nužne poruke u Supabase Auth → SMTP Settings uključi custom SMTP. Host smtp.resend.com, port 465, korisnik resend, lozinka zasebni Resend ključ. Unesi adresu pošiljatelja na verificiranoj domeni i ime NiksXP. Testiraj potvrdu i oporavak sa zasebnom probnom adresom.
- Kampanje se šalju ručno iz /admin. Za reklame uvijek odaberi Promotivne obavijesti. Ostale tri vrste koristi samo za odgovarajući urednički sadržaj. Poslužitelj ponovno provjerava privolu, potvrdu adrese i blokadu za svakog primatelja. HTML poruka ima jedinstveni link za odjavu svih neobaveznih poruka. Otvori ga u privatnom prozoru i potvrdi odjavu. Nužne poruke i dalje rade.
- Drži administratorsku karticu otvorenu do kraja slanja. Za male liste zahtjevi idu pojedinačno svakih 2,2 sekunde. Nema trajnog reda ni automatskog nastavka nakon prekida. Ponovljena kampanja može proizvesti duplikate. Prije masovnog slanja uvedi trajni red, praćenje isporuka i pritužbi.

## 3. YouTube i uređivanje stranice

U Google Cloud Console izradi projekt. U APIs & Services → Library omogući YouTube Data API v3. U Credentials napravi API key, ograniči ga na YouTube Data API v3 i postavi YOUTUBE_API_KEY na poslužitelju. Nemoj ga ograničiti na HTTP referrer preglednika jer se dohvat izvršava na poslužitelju.

Aplikacija čita do 50 najnovijih objava uploads playliste kanala UCenEqX2t037dpgCOurk_cTA. Next osvježava podatke na zahtjev nakon 600 sekundi. Rezervni izvor je javni XML feed s manjim brojem objava. Ako su oba nedostupna, /videozapisi nudi učitavanje playliste i poveznicu na @niksxpyt. YouTube može ograničiti ugradnju pojedinih snimki.

- U /admin → Videozapisi otvori učitani naslov, upiši točan naziv kategorije, po potrebi označi Istakni i spremi. Time stvaraš trajni lokalni zapis s prednošću nad feedom. Za starije snimke koristi Dodaj i 11 znakova YouTube ID-a iza v=. Automatski dohvaćeni videozapisi nemaju ručno dodijeljenu kategoriju dok ih ne spremiš. Brisanje lokalnog zapisa vraća verziju s kanala ako je još dostupna.
- Novosti i videozapisi s budućim datumom pojavljuju se pri prvom učitavanju nakon tog vremena. Raspored je vidljiv unaprijed. Obrazac koristi lokalno vrijeme urednika, javni prikaz vrijeme Zagreba.
- U Postavkama spremi HTTPS adrese logotipa, Instagrama, Facebooka i TikToka te svoj opis. Dok ih ne uneseš prikazuje se samo poznati YouTube profil. Profilnu sliku odaberi s uređaja u profilu i klikni Spremi profil. Podržani su JPG, PNG i WebP do 10 MB. Slika se obrezuje po sredini i sprema kao WebP u postojeće polje avatar.
- U Zajednici isprobaj temu, odgovor, prijavu, prijedlog i glasanje s dva testna računa. Provjeri Moderiranje i prijave. Brisanjem teme brišu se povezani odgovori. Statistika prikazuje brojeve zapisa u aplikaciji.

## 4. Vercel i domena

1. Prenesi repozitorij na GitHub i u Vercelu odaberi Add New → Project → Import. Postavi direktorij s package.json kao korijen, Next.js preset, Node 24, `npm ci` i `npm run build`.
2. Unesi sve vrijednosti iz .env.example u Environment Variables za odgovarajuće okruženje. Za Preview koristi zaseban stabilan URL i razvojne servise. Nakon promjene varijabli napravi novi deploy.
3. Pod Settings → Domains dodaj niksxp.xyz te www.niksxp.xyz s preusmjeravanjem na glavnu domenu. Kod registrara postavi A ili ALIAS za korijen i CNAME za www prema aktualnim vrijednostima iz Vercela. Provjeri TLS, robots.txt i sitemap.xml.
4. Prije javne objave dopuni pravne tekstove stvarnim podacima voditelja obrade, rokovima čuvanja, pravilima za maloljetnike i kontaktom. Za potvrdu u AdSenseu odaberi metaoznaku. Oznaka google-adsense-account već je u zaglavlju. Skripta se učitava nakon privole u /kolacici. Prije aktiviranja oglasa uvedi certificirani CMP gdje je propisan. Datoteka public/ads.txt već je uključena.
5. Na domeni ponovi registraciju, oporavak, reprodukciju, kontakt, kampanju na probnoj listi i odjavu. Prije većeg prometa uvedi ciljanu paginaciju i agregacije jer trenutačni prikaz za malu zajednicu učitava zapise u serijama na poslužitelju.

## Provjere

```sh
npm test
npm run build
npm run smoke
npm start
```

Prvi test pokreće stvarnu migraciju u izoliranom PostgreSQL-u (PGlite) sa simuliranom auth shemom. Smoke test pokreće produkcijski Next na portu 3702 i lokalnu zamjenu za Supabase API na 3701. Provjerava sesiju, forum, zabranu upisa običnim i blokiranim korisnicima te objavu administratora. Testovi ne šalju stvarnu poštu niti mijenjaju udaljenu bazu.

## Objave i tražilica

U /admin odaberi Nova objava, napiši tekst i izaberi jednu od pet naslovnica ili unesi HTTPS adresu vlastite slike. Prazan datum objavljuje tekst odmah. Budući datum zakazuje prikaz. Najnovije tri objave pojavljuju se na naslovnici, a sve dostupne objave na /objave. Objave se spremaju kao news s oznakom extra.article u postojećoj bazi. Stare novosti ostaju u rubrici Novosti.

Gornja lupa vodi na /pretraga. Pretraži tekst, naslov, korisničko ime autora ili kategoriju i suzi rezultate odabirom vrste sadržaja. Kvačice nisu obavezne. Administracija ima vlastitu tražilicu unutar odabranog odjeljka.

Stranica O meni i tražilica čitaju opis kanala @niksxpyt putem YouTube Data API-ja uz YOUTUBE_API_KEY. Ako opis nije dostupan, prikazuje se opis iz administracije ili zadani tekst.
