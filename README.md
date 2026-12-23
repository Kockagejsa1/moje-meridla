# MŮJ ODEČET

PWA pro soukromou evidenci elektřiny, plynu a vody. Data v telefonu zůstávají v původním klíči localStorage `mojeMeridla`. Export/import JSON a Excel zůstávají dostupné.

## Life OS – soukromá cloudová kopie

1. V aplikaci otevři Nastavení → Life OS.
2. Přihlas se stejně jako v Můj trénink (uživatelský účet aplikace, ne administrace Supabase).
3. Zvol Odeslat do cloudu a potvrď počet odečtů. Kopie se aktualizuje ručně, originál v telefonu se nemění.
4. Stažení vytvoří soubor JSON; lokální data nepřepíše. Obnova z JSON je samostatná akce.

Supabase ukládá kopii do `public.meter_state` (user_id, payload, revision, updated_at). RLS povoluje pouze vlastníkovi SELECT/INSERT/UPDATE payload; anonymní klient nemá přístup. SQL schéma je v docs/life-os-meter-state.sql a již bylo nasazeno v projektu Life OS. V repozitáři není žádný osobní záznam ani tajný klíč; veřejný publishable key je určen pro klientské použití s RLS.

## Testy

```sh
node tests/regression.cjs
node tests/cloud-sync.cjs
```
