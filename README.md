<img src="images/icon.png" alt="Vízóra kártya ikon" width="96">

# Vízóra kártya

Home Assistant-kártya, amely egy mechanikus vízóra számlapján mutatja az óraállást. Az entitás literben mér, a kártya köbméterben jelenít meg.

*A mechanical water meter face for Home Assistant dashboards. [English summary](#english) below.*

![A kártya világos és sötét témában](images/preview.png)

## Mit tud

- A litert köbméterre váltja: 193 450 liter = 0193,450 m³. A bal oldali számjegyek az egész köbmétert, a pirosak a tizedeseket mutatják.
- A számdobok a valódi órához hasonlóan fordulnak: az utolsó folyamatosan, a többi 9-ről 0-ra váltáskor.
- Kezdő óraállás is megadható, ha az érzékelő nulláról számol.
- Ha az állás nem fér ki a beállított számjegyeken, több egész számjegy jelenik meg.
- A Home Assistant aktív témájának színeit követi, világos és sötét módban is.
- Koppintásra megnyílik az entitás előzménye.
- Magyarul és angolul is használható, az alapértelmezett a magyar.

A képek mintaadatokkal készültek.

## Telepítés

### Home Assistant 2026.11 vagy újabb (Marketplace)

A HACS a 2026.11-es verziótól Marketplace néven a Home Assistant része.

[![Megnyitás a Home Assistantban](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=LouiS22&repository=vizora-card&category=plugin)

Vagy kézzel:

1. **Beállítások → Marketplace → Hozzáadás hivatkozásból**.
2. Hivatkozás: `https://github.com/LouiS22/vizora-card`. Ha a típust is kéri, válaszd az **Irányítópult** lehetőséget.
3. Nyisd meg a **Vízóra kártya** oldalát, és telepítsd.
4. Frissítsd a böngészőt, és add hozzá a kártyát egy irányítópulthoz.

### Home Assistant 2026.2–2026.10 (HACS)

1. HACS → jobb felső ⋮ → **Custom repositories**.
2. Repository: `https://github.com/LouiS22/vizora-card`, Type: **Dashboard** → **Add**.
3. Keresd meg a **Vízóra kártya** kártyát, majd **Download**.
4. Frissítsd a böngészőt, és add hozzá a kártyát egy irányítópulthoz.

### Kézi telepítés

Másold a `dist/vizora-card.js` fájlt a `/config/www/` mappába, és vedd fel erőforrásként: `/local/vizora-card.js`, JavaScript-modul.

## Beállítás

Minden beállítás elérhető a vizuális szerkesztőben is.

<img src="images/editor.png" alt="A kártya vizuális szerkesztője" width="640">

Vagy YAML-ban:

```yaml
type: custom:vizora-card
entity: sensor.vizora_allas
```

| Kulcs | Alapérték | Leírás |
|---|---|---|
| `entity` | kötelező | A vízóra állását adó entitás |
| `name` | az entitás neve | A kártya címe, ha a `show_name` be van kapcsolva |
| `language` | `hu` | A kártya nyelve: `hu` (magyar) vagy `en` (angol) |
| `unit` | `auto` | Az entitás mértékegysége: `auto`, `L` vagy `m³`. Automatikusan az entitás saját egysége, ennek hiányában liter |
| `offset` | `0` | Kezdő óraállás m³-ben, hozzáadódik az entitás értékéhez |
| `integer_digits` | `4` | Az egész köbméter számjegyei (1–8) |
| `decimals` | `3` | Piros számjegyek száma (0–3); 3 esetén literes, 2 esetén tízliteres pontosság |
| `show_name` | `false` | Név megjelenítése |
| `smooth` | `true` | Folyamatosan forduló utolsó számjegy; `false` esetén mindig egész számjegy látszik |

## Színek

A kártya a Home Assistant aktív témájához igazodik, külön beállítást nem igényel. Ha a téma vagy a sötét mód változik, a kártya azonnal követi. Saját témában ezek a változók hatnak rá:

| Témaváltozó | Mit színez |
|---|---|
| `primary-text-color` | Az egész köbméterek számjegyei, a tizedesjel és a dobok jelei |
| `error-color` | A tizedesek (piros) számjegyei |
| `card-background-color` | A számdobok háttere |
| `secondary-background-color` | Az előlap |
| `secondary-text-color` | Az „m³” felirat és a számdobok kerete |

## English

Shows a water meter reading on a mechanical meter face. The entity is measured in litres and displayed in cubic metres: 193,450 L reads 0193.450 m³. The card is in Hungarian by default; set `language: en` for English.

Install:

- **Home Assistant 2026.11 or newer:** **Settings → Marketplace → Add from link**, enter `https://github.com/LouiS22/vizora-card`, then install it.
- **2026.2–2026.10:** HACS → ⋮ → **Custom repositories** → the same address, type **Dashboard** → **Download**.

Then add this to a dashboard:

```yaml
type: custom:vizora-card
entity: sensor.water_meter
language: en
```

Use `offset` (m³) if your sensor counts from zero.

Colours follow the active Home Assistant theme in light and dark mode: `primary-text-color` (whole digits), `error-color` (decimals), `card-background-color` (drums), `secondary-background-color` (face) and `secondary-text-color` (unit and frames).

## Változások

Lásd: [CHANGELOG.md](CHANGELOG.md).

## Licenc

[MIT](LICENSE)
