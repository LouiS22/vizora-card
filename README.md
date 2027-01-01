<img src="images/icon.png" alt="Vízóra kártya ikon" width="96">

# Vízóra kártya

Home Assistant-kártya, amely egy mechanikus vízóra számlapján mutatja az óraállást. Az entitás literben mér, a kártya köbméterben jelenít meg, és minden új értéknél továbbfordul.

*A mechanical water meter face for Home Assistant dashboards. [English summary](#english) below.*

![A kártya világos és sötét témában](images/preview.png)

## Mit tud

- A litert köbméterre váltja: 193 450 liter = 0193,450 m³. A bal oldali számjegyek az egész köbmétert, a pirosak a tizedeseket mutatják.
- A számdobok a valódi órához hasonlóan fordulnak: az utolsó folyamatosan, a többi 9-ről 0-ra váltáskor.
- Kezdő óraállás is megadható, ha az érzékelő nulláról számol.
- Ha az állás nem fér ki a beállított számjegyeken, több egész számjegy jelenik meg.
- A Home Assistant aktív témájának színeit követi, világos és sötét módban is.
- Koppintásra vagy Enterre megnyílik az entitás részletes nézete az előzményekkel.
- Vizuális szerkesztővel, YAML nélkül is beállítható.
- Magyarul és angolul is használható, az alapértelmezett a magyar.

A képek mintaadatokkal készültek.

<!-- ha-marketplace:exclude-start -->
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

1. Töltsd le a `vizora-card.js` fájlt a [legújabb kiadásból](https://github.com/LouiS22/vizora-card/releases/latest), és másold a `/config/www/` mappába. Ha a mappát most hoztad létre, indítsd újra a Home Assistantot.
2. **Beállítások → Irányítópultok → ⋮ → Erőforrások**: vedd fel a `/local/vizora-card.js` címet **JavaScript-modul** típussal.
3. Frissítsd a böngészőt, és add hozzá a kártyát egy irányítópulthoz.
<!-- ha-marketplace:exclude-end -->

## Frissítés

A Marketplace és a HACS jelzi, ha új verzió jelent meg. Telepítés után frissítsd a böngészőt, a telefonos alkalmazást pedig zárd be teljesen, és nyisd meg újra.

Kézi telepítésnél cseréld le a fájlt, és írj verziószámot az erőforrás címe után, például `/local/vizora-card.js?v=1.1.3`. Enélkül a böngésző a régi változatot mutathatja.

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
| `entity` | kötelező | A vízóra állását adó entitás: `sensor`, `input_number`, `number` vagy `counter` |
| `name` | az entitás neve | A kártya címe, ha a `show_name` be van kapcsolva |
| `language` | `hu` | A kártya és a szerkesztő nyelve: `hu` (magyar) vagy `en` (angol) |
| `unit` | `auto` | Az entitás mértékegysége: `auto`, `L` vagy `m³`, lásd [Mértékegységek](#mértékegységek) |
| `offset` | `0` | Kezdő óraállás m³-ben, hozzáadódik az entitás értékéhez |
| `integer_digits` | `4` | Az egész köbméter számjegyei (1–8) |
| `decimals` | `3` | Piros számjegyek száma (0–3); 3 esetén literes, 2 esetén tízliteres pontosság |
| `show_name` | `false` | Név megjelenítése |
| `smooth` | `true` | Folyamatosan forduló utolsó számjegy; `false` esetén mindig egész számjegy látszik |

### Példák

Az érzékelő nulláról számol, a valódi óra viszont 193,45 m³-en állt az indításakor:

```yaml
type: custom:vizora-card
entity: sensor.vizora_allas
offset: 193.45
```

Hideg- és melegvízóra egymás alatt, névvel:

```yaml
type: vertical-stack
cards:
  - type: custom:vizora-card
    entity: sensor.hidegviz
    name: Hidegvíz
    show_name: true
  - type: custom:vizora-card
    entity: sensor.melegviz
    name: Melegvíz
    show_name: true
```

### Mértékegységek

Az `auto` beállítás az entitás saját mértékegységét használja, és mindig köbméterre vált. Ismeri a liter (`L`, `mL`), a köbméter (`m³`), a gallon (`gal`) és a köbláb (`ft³`, `CCF`, `MCF`) egységeket. Ha az entitásnak nincs mértékegysége, az értéket literben értelmezi.

Ha az entitás hibás egységet ad meg, az `unit: L` vagy az `unit: m³` felülírja.

## Színek

A kártya a Home Assistant aktív témájához igazodik, külön beállítást nem igényel. Ha a téma vagy a sötét mód változik, a kártya azonnal követi. Saját témában ezek a változók hatnak rá:

| Témaváltozó | Mit színez |
|---|---|
| `primary-text-color` | Az egész köbméterek számjegyei, a tizedesjel és a dobok jelei |
| `error-color` | A tizedesek (piros) számjegyei |
| `card-background-color` | A számdobok háttere |
| `secondary-background-color` | Az előlap |
| `secondary-text-color` | Az „m³” felirat és a számdobok kerete |

## Hibaelhárítás

| Üzenet vagy jelenség | Mit jelent, mit tehetsz |
|---|---|
| Az entitás nem található | Nincs ilyen azonosítójú entitás. Válaszd ki újra a szerkesztőben. |
| Az óraállás nem elérhető | Az érzékelő most nem ad értéket. Amint ad, a számláló visszatér. |
| Az entitás állapota nem szám | Olyan entitást válassz, amelynek az állapota az óraállás. |
| Ismeretlen mértékegység | Ha az entitás átfolyást mér (például `L/min`), válassz helyette mennyiséget mérőt. Ha litert vagy köbmétert mér, csak szokatlanul írt egységgel, add meg az `unit` értékét. |
| Az óraállás nem lehet negatív | Az entitás értéke és az `offset` összege nulla alatti. Ellenőrizd a kezdő óraállást. |
| Az állás ezerszeres vagy ezredrésznyi | Az entitás mértékegysége hibás. Állítsd be az `unit` értékét. |
| Az állás eltér a valódi órától | Add meg a különbséget az `offset` beállításban, m³-ben. |
| Nem fordulnak a számdobok, csak átváltanak | A készüléken be van kapcsolva az animációk csökkentése, a kártya ezt követi. |
| „Custom element doesn't exist: vizora-card” | A böngésző még nem töltötte be a kártyát. Frissítsd az oldalt, és ellenőrizd az erőforrást. |

Más hibát [itt jelezhetsz](https://github.com/LouiS22/vizora-card/issues).

## English

Shows a water meter reading on a mechanical meter face. The entity is measured in litres and displayed in cubic metres: 193,450 L reads 0193.450 m³. The card is in Hungarian by default; set `language: en` for English.

<!-- ha-marketplace:exclude-start -->
Install:

- **Home Assistant 2026.11 or newer:** **Settings → Marketplace → Add from link**, enter `https://github.com/LouiS22/vizora-card`, then install it.
- **2026.2–2026.10:** HACS → ⋮ → **Custom repositories** → the same address, type **Dashboard** → **Download**.
<!-- ha-marketplace:exclude-end -->

Then add this to a dashboard, or use the visual editor:

```yaml
type: custom:vizora-card
entity: sensor.water_meter
language: en
```

| Key | Default | Description |
|---|---|---|
| `entity` | required | Entity holding the meter reading: `sensor`, `input_number`, `number` or `counter` |
| `name` | entity name | Card title, shown when `show_name` is on |
| `language` | `hu` | Language of the card and its editor: `hu` (Hungarian) or `en` (English) |
| `unit` | `auto` | Unit of the entity: `auto`, `L` or `m³` |
| `offset` | `0` | Initial reading in m³, added to the entity value |
| `integer_digits` | `4` | Digits for whole cubic metres (1–8) |
| `decimals` | `3` | Number of red digits (0–3); 3 gives one-litre, 2 gives ten-litre resolution |
| `show_name` | `false` | Show the name |
| `smooth` | `true` | Continuously rolling last digit; `false` always shows whole digits |

With `unit: auto` the card converts from the entity's own unit (`L`, `mL`, `m³`, `gal`, `ft³`, `CCF`, `MCF`) and assumes litres if there is none.

Colours follow the active Home Assistant theme in light and dark mode: `primary-text-color` (whole digits), `error-color` (decimals), `card-background-color` (drums), `secondary-background-color` (face) and `secondary-text-color` (unit and frames).

After an update, reload the browser. Report problems in the [issue tracker](https://github.com/LouiS22/vizora-card/issues).

## Változások

Lásd: [CHANGELOG.md](CHANGELOG.md).

## Licenc

[MIT](LICENSE)
