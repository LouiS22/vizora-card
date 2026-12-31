import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// A kártya böngészőben fut; a számításokhoz ennyi helyettesítő elég.
const registry = new Map();
globalThis.HTMLElement ??= class {};
globalThis.window ??= globalThis;
globalThis.customElements ??= {
  get: (name) => registry.get(name),
  define: (name, element) => registry.set(name, element),
};

const { VERSION, drumPositions, normalizeConfig, readMeter, toCubicMetres } = await import(
  "../dist/vizora-card.js"
);
const Card = registry.get("vizora-card");
const [entry] = window.customCards;

const sensor = (state, unit = "L", extra = {}) => ({
  state: String(state),
  attributes: { ...(unit ? { unit_of_measurement: unit } : {}), ...extra },
});
const base = { entity: "sensor.vizora" };
const shown = (positions) => positions.map(Math.floor).join("");

test("literből köbméter", () => {
  assert.equal(toCubicMetres(193450, "L"), 193.45);
  assert.equal(toCubicMetres(193450, undefined), 193.45);
  assert.equal(toCubicMetres(193.45, "m³"), 193.45);
  assert.ok(Math.abs(toCubicMetres(1000, "gal") - 3.785411784) < 1e-9);
  assert.equal(toCubicMetres(5, "kWh"), null);
});

test("alapbeállítással 193 450 L = 0193,450 m³", () => {
  const { integer_digits, decimals } = normalizeConfig(base);
  assert.equal(shown(drumPositions(193.45, integer_digits, decimals)), "0193450");
  assert.equal(shown(drumPositions(193.45, 4, 2)), "019345");
  assert.deepEqual(drumPositions(193.45, 4, 2), [0, 1, 9, 3, 4, 5]);
});

test("minden literérték a helyes számjegyeket adja", () => {
  for (let litres = 0; litres <= 1_100_000; litres += 7) {
    const text = String(litres).padStart(7, "0");
    assert.equal(shown(drumPositions(toCubicMetres(litres, "L"), 4, 3, false)), text);
    assert.equal(
      shown(drumPositions(toCubicMetres(litres, "L"), 4, 2, false)),
      text.slice(0, 6),
    );
  }
});

test("átfordulás: a következő dob csak 9 és 0 között mozdul", () => {
  const near = (actual, expected) =>
    actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 1e-6, `${actual}`));
  near(drumPositions(193.458, 4, 2), [0, 1, 9, 3, 4, 5.8]);
  near(drumPositions(193.495, 4, 2), [0, 1, 9, 3, 4.5, 9.5]);
  near(drumPositions(199.995, 4, 2), [0, 1.5, 9.5, 9.5, 9.5, 9.5]);
  near(drumPositions(193.495, 4, 2, false), [0, 1, 9, 3, 4, 9]);
});

test("a túl nagy állás nem csonkul", () => {
  assert.equal(shown(drumPositions(12345.67, 4, 2)), "1234567");
  assert.equal(shown(drumPositions(0, 4, 2)), "000000");
  assert.equal(shown(drumPositions(42, 3, 0)), "042");
});

test("óraállás és hibák", () => {
  const config = normalizeConfig(base);
  assert.deepEqual(readMeter(sensor(193450), config), { cubicMetres: 193.45 });
  assert.deepEqual(readMeter(sensor(450), normalizeConfig({ ...base, offset: 193 })), {
    cubicMetres: 193.45,
  });
  // A kézzel megadott egység felülírja az entitásét
  assert.deepEqual(readMeter(sensor(2, "L"), normalizeConfig({ ...base, unit: "m³" })), {
    cubicMetres: 2,
  });
  assert.match(readMeter(undefined, config).error, /nem található: sensor\.vizora/);
  for (const state of ["unavailable", "unknown", "", " ", "abc", "-5"]) {
    assert.ok(readMeter(sensor(state), config).error, state);
  }
  assert.match(readMeter(sensor(1, "kWh"), config).error, /Ismeretlen mértékegység: kWh/);
  assert.match(
    readMeter(sensor("unavailable"), normalizeConfig({ ...base, language: "en" })).error,
    /unavailable/,
  );
});

test("beállítások: magyar az alapértelmezett, a hibásat elutasítja", () => {
  const config = normalizeConfig(base);
  assert.equal(config.language, "hu");
  assert.equal(config.integer_digits, 4);
  assert.equal(config.decimals, 3);
  assert.equal(normalizeConfig({ ...base, decimals: "" }).decimals, 3);
  // Az 1.0.0-s kártya megszűnt kulcsai nem okoznak hibát
  assert.ok(normalizeConfig({ ...base, serial: "12345678 A", show_barcode: true }));
  assert.throws(() => normalizeConfig(undefined), /Hiányzó/);
  assert.throws(() => normalizeConfig({}), /Adj meg egy entitást/);
  assert.throws(() => normalizeConfig({ language: "en" }), /define an entity/);
  for (const bad of [
    { decimals: 4 },
    { decimals: 1.5 },
    { integer_digits: 0 },
    { unit: "kWh" },
    { language: "de" },
    { offset: "x" },
  ]) {
    assert.throws(() => normalizeConfig({ ...base, ...bad }), /Hibás érték/);
  }
});

test("Home Assistant kártya API", () => {
  const states = {
    "sensor.homerseklet": sensor(21, "°C", { device_class: "temperature" }),
    "sensor.vizora": sensor(193450, "L", { device_class: "water" }),
  };
  assert.equal(entry.type, "vizora-card");
  assert.equal(entry.name, "Vízóra");
  assert.deepEqual(Card.getStubConfig({ states }, Object.keys(states), []), base);
  assert.deepEqual(Card.getStubConfig({ states: {} }, [], []), { entity: "" });
  assert.deepEqual(entry.getEntitySuggestion({ states }, "sensor.vizora"), {
    config: { type: "custom:vizora-card", entity: "sensor.vizora" },
  });
  assert.equal(entry.getEntitySuggestion({ states }, "sensor.homerseklet"), null);

  const { columns } = Card.prototype.getGridOptions();
  assert.equal(columns % 3, 0);
});

test("a szerkesztő minden mezőjének van magyar és angol felirata", () => {
  const form = Card.getConfigForm();
  const names = form.schema.flatMap((item) => (item.schema ?? [item]).map(({ name }) => name));
  for (const language of [undefined, "hu", "en"]) {
    form.assertConfig({ language });
    for (const name of names) assert.ok(form.computeLabel({ name }), `${language}: ${name}`);
  }
  form.assertConfig({});
  assert.equal(form.computeLabel({ name: "offset" }), "Kezdő óraállás (m³)");
  form.assertConfig({ language: "en" });
  assert.equal(form.computeLabel({ name: "offset" }), "Initial reading (m³)");
});

test("a dokumentáció követi a kártyát", () => {
  const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
  const [hungarian, english] = read("README.md").split("\n## English\n");
  const { entity, ...defaults } = normalizeConfig(base);

  for (const section of [hungarian, english]) {
    assert.ok(section.includes("| `entity` |"));
    assert.ok(section.includes("| `name` |"));
    for (const [key, value] of Object.entries(defaults)) {
      assert.ok(section.includes(`| \`${key}\` | \`${value}\` |`), `${key}: ${value}`);
    }
    for (const unit of ["L", "mL", "m³", "gal", "ft³", "CCF", "MCF"]) {
      assert.ok(section.includes(`\`${unit}\``), unit);
      assert.ok(toCubicMetres(1, unit) > 0, unit);
    }
  }
  assert.ok(read("CHANGELOG.md").includes(`\n## ${VERSION} – `));
  assert.equal(JSON.parse(read("package.json")).version, VERSION);
});
