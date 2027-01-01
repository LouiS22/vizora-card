# Kiadási jegyzék

## 1.1.3 – 2027-01-01

### Javítva

- A Marketplace-ben a kártya oldalán már nem jelennek meg a telepítési lépések, mert ott a Telepítés gomb is látszik. A kártya működése nem változott.

### In English

- The Marketplace page of the card no longer shows the installation steps, as it has its own install button. The card itself is unchanged.

## 1.1.2 – 2026-12-31

### Javítva

- Bővebb dokumentáció: frissítés, példák, mértékegységek, hibaelhárítás és teljes angol beállítási táblázat. A kártya működése nem változott.

### In English

- Extended documentation: updating, examples, units, troubleshooting and a full English options table. The card itself is unchanged.

## 1.1.1 – 2026-12-29

### Javítva

- A számláló a Home Assistant aktív témájának színeit követi, világos és sötét módban is. Korábban rögzített színei voltak.

### In English

- The counter now follows the colours of the active Home Assistant theme in light and dark mode instead of fixed colours.

## 1.1.0 – 2026-12-29

### Változott

- Alapból három piros számjegy látszik, így a kártya literre pontos.
- A név alapból nem látszik, a `show_name` beállítással bekapcsolható.

### Törölve

- A gyári szám és a vonalkód. A régi `serial` és `show_barcode` beállítás nem okoz hibát, a kártya figyelmen kívül hagyja.

### In English

- Three red digits by default (one-litre resolution). Serial number and barcode removed, name hidden by default.

## 1.0.0 – 2026-12-29

### Új

- Mechanikus vízóra számlapja, amely a literben mért fogyasztást köbméterben mutatja.
- Forduló számdobok, gyári szám, vonalkód és kezdő óraállás.
- Vizuális szerkesztő magyarul és angolul.
- Home Assistant 2026.12.4-en és 2026.2.3-on tesztelve, szimulált érzékelőkkel.

### In English

- First release: a mechanical water meter face that shows litres as cubic metres, with rolling digits, serial number, barcode, initial reading and a visual editor in Hungarian and English. Tested on Home Assistant 2026.12.4 and 2026.2.3 with simulated sensors.
