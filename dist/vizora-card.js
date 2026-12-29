/**
 * Vízóra kártya – mechanikus vízóra számlapja Home Assistant irányítópulthoz.
 * Water meter card – a mechanical water meter face for Home Assistant dashboards.
 *
 * License: MIT
 */
export const VERSION = "1.0.0";

const CARD_TYPE = "vizora-card";
const DEFAULT_LANGUAGE = "hu";

/* ------------------------------------------------------------------ */
/* Nyelvek / Languages                                                 */
/* ------------------------------------------------------------------ */

const TEXTS = {
  hu: {
    card_name: "Vízóra",
    card_description:
      "Mechanikus vízóra számlapja: a literben mért fogyasztást köbméterben mutatja.",
    reading: "Vízóra állása",
    not_found: "Az entitás nem található",
    unavailable: "Az óraállás nem elérhető",
    not_numeric: "Az entitás állapota nem szám",
    negative: "Az óraállás nem lehet negatív",
    unknown_unit: "Ismeretlen mértékegység",
    err_config: "Hiányzó kártyabeállítás",
    err_entity: "Adj meg egy entitást (entity)",
    err_option: (name, allowed) => `Hibás érték: ${name} (lehetséges: ${allowed})`,
    form: {
      entity: "Vízóra entitás",
      name: "Név",
      serial: "Gyári szám",
      language: "Nyelv",
      unit: "Az entitás mértékegysége",
      offset: "Kezdő óraállás (m³)",
      integer_digits: "Fekete számjegyek (m³)",
      decimals: "Piros számjegyek (tizedesek)",
      show_name: "Név megjelenítése",
      show_barcode: "Vonalkód megjelenítése",
      smooth: "Folyamatosan forduló utolsó számjegy",
    },
    help: {
      language: "Alapértelmezett: magyar.",
      unit: "Alapértelmezett: automatikus.",
      serial: "Az előlap tetején jelenik meg, és ezt tartalmazza a vonalkód is.",
      offset: "Ennyit ad hozzá az entitás értékéhez, hogy egyezzen a valódi órával.",
      decimals: "2 esetén tízliteres, 3 esetén literes pontosság.",
    },
    unit_auto: "Automatikus (ha nincs megadva: liter)",
  },
  en: {
    card_name: "Water meter",
    card_description:
      "A mechanical water meter face: shows usage measured in litres as cubic metres.",
    reading: "Water meter reading",
    not_found: "Entity not found",
    unavailable: "The meter reading is unavailable",
    not_numeric: "The entity state is not a number",
    negative: "The meter reading cannot be negative",
    unknown_unit: "Unknown unit of measurement",
    err_config: "Missing card configuration",
    err_entity: "You need to define an entity",
    err_option: (name, allowed) => `Invalid value: ${name} (allowed: ${allowed})`,
    form: {
      entity: "Water meter entity",
      name: "Name",
      serial: "Serial number",
      language: "Language",
      unit: "Unit of the entity",
      offset: "Initial reading (m³)",
      integer_digits: "Black digits (m³)",
      decimals: "Red digits (decimals)",
      show_name: "Show name",
      show_barcode: "Show barcode",
      smooth: "Continuously rolling last digit",
    },
    help: {
      language: "Default: Hungarian (magyar).",
      unit: "Default: automatic.",
      serial: "Shown at the top of the face and encoded in the barcode.",
      offset: "Added to the entity value so that it matches the real meter.",
      decimals: "2 gives ten-litre, 3 gives one-litre resolution.",
    },
    unit_auto: "Automatic (litres if not set)",
  },
};

const LANGUAGES = Object.keys(TEXTS);

const textsFor = (language) => TEXTS[language] ?? TEXTS[DEFAULT_LANGUAGE];

/* ------------------------------------------------------------------ */
/* Számítás / Calculation                                              */
/* ------------------------------------------------------------------ */

/** Hány liter egy egység. / Litres per unit. */
const LITRES_PER_UNIT = {
  l: 1,
  liter: 1,
  litre: 1,
  ml: 0.001,
  "m³": 1000,
  m3: 1000,
  gal: 3.785411784,
  "ft³": 28.316846592,
  ft3: 28.316846592,
  ccf: 2831.6846592,
  mcf: 28316.846592,
};

const UNIT_OPTIONS = ["auto", "L", "m³"];

/** Az entitás értéke köbméterben, ismeretlen egységnél null. */
export function toCubicMetres(value, unit) {
  const key = String(unit ?? "").trim().toLowerCase() || "l";
  const factor = LITRES_PER_UNIT[key];
  return factor === undefined ? null : (value * factor) / 1000;
}

/**
 * A számdobok helyzete balról jobbra, 0 és 10 között. A tört rész azt mutatja,
 * mennyire fordult a dob a következő számjegy felé. Ha az érték nem fér el,
 * több fekete számjegy készül, így az állás sosem csonkul.
 */
export function drumPositions(cubicMetres, integerDigits, decimals, smooth = true) {
  // A lebegőpontos hibák (pl. 19344.999999) ne fordítsák el a dobokat
  const scaled = Math.round(cubicMetres * 10 ** decimals * 1e6) / 1e6;
  const whole = Math.floor(scaled);
  const digits = String(whole).padStart(integerDigits + decimals, "0");

  let carry = smooth ? scaled - whole : 0;
  const positions = [];
  for (let i = digits.length - 1; i >= 0; i--) {
    const position = Number(digits[i]) + carry;
    positions.unshift(position);
    // A következő dob csak akkor mozdul, amikor ez 9-ről 0-ra fordul
    carry = position > 9 ? position - 9 : 0;
  }
  return positions;
}

/* ------------------------------------------------------------------ */
/* Vonalkód (Code 128 B) / Barcode                                     */
/* ------------------------------------------------------------------ */

const CODE128 = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 " +
  "112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 " +
  "311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 " +
  "112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 " +
  "313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
  "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 " +
  "122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 " +
  "124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 " +
  "114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112"
).split(" ");

/** A szöveg vonalai modulokban: [{ x, width }], és a teljes szélesség. */
export function barcode(text) {
  const values = [...text]
    .map((char) => char.charCodeAt(0) - 32)
    .filter((value) => value >= 0 && value <= 94);
  if (!values.length) return { bars: [], width: 0 };

  const START_B = 104;
  const STOP = 106;
  const checksum =
    values.reduce((sum, value, index) => sum + value * (index + 1), START_B) % 103;

  const bars = [];
  let x = 0;
  for (const code of [START_B, ...values, checksum, STOP]) {
    [...CODE128[code]].forEach((size, index) => {
      if (index % 2 === 0) bars.push({ x, width: Number(size) });
      x += Number(size);
    });
  }
  return { bars, width: x };
}

/* ------------------------------------------------------------------ */
/* Rajz / Drawing                                                      */
/* ------------------------------------------------------------------ */

/** Az óra számjegyei 80 × 140-es mezőben, betűtípustól függetlenül. */
const DIGIT_PATHS = [
  "M40 8C18 8 8 24 8 44V96C8 116 18 132 40 132S72 116 72 96V44C72 24 62 8 40 8Z",
  "M40 6V134",
  "M10 42C10 20 22 8 41 8S71 20 71 39C71 70 10 96 10 132H73",
  "M11 26C16 14 26 8 40 8C58 8 69 19 69 36S57 65 36 65C59 65 72 78 72 98S57 132 37 132C22 132 12 125 7 112",
  "M50 8L9 90H75M55 56V134",
  "M69 8H18L13 64C21 56 30 53 40 53C60 53 72 69 72 91S59 132 38 132C24 132 13 126 7 114",
  "M58 7C32 28 8 60 8 94A32 38 0 1 0 72 94A32 38 0 1 0 8 94",
  "M7 8H72C52 44 37 88 33 134",
  "M40 8A26 28 0 1 0 40 64A26 28 0 1 0 40 8ZM40 64A32 34 0 1 0 40 132A32 34 0 1 0 40 64Z",
  "M22 133C48 112 72 80 72 46A32 38 0 1 0 8 46A32 38 0 1 0 72 46",
];

const WINDOW_WIDTH = 124;
const WINDOW_HEIGHT = 200;
const WINDOW_PITCH = 177;
const DIGIT_PITCH = 165; // két számjegy távolsága a dobon
const DIGIT_TOP = 22;
const MARGIN = 44;

const SVG_NS = "http://www.w3.org/2000/svg";

function svg(tag, attributes = {}, ...children) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  element.append(...children);
  return element;
}

const gradient = (id, vertical, stops) =>
  svg(
    "linearGradient",
    { id, x1: 0, y1: 0, x2: vertical ? 0 : 1, y2: vertical ? 1 : 0 },
    ...stops.map(([offset, color, opacity]) =>
      svg("stop", { offset, "stop-color": color, "stop-opacity": opacity }),
    ),
  );

/** Egy számdob; a visszaadott szalagot függőlegesen kell eltolni. */
function buildDrum({ x, y, red, marks, last }) {
  const strip = svg("g", { class: red ? "digit red" : "digit" });
  for (let k = -1; k <= 11; k++) {
    const top = k * DIGIT_PITCH;
    strip.append(
      svg("path", {
        d: DIGIT_PATHS[(k + 10) % 10],
        transform: `translate(${marks ? 10 : 18} ${top + DIGIT_TOP}) scale(1.1 1)`,
      }),
    );
    if (marks) {
      const width = red ? 19 : 11;
      for (const offset of [0, DIGIT_PITCH / 2]) {
        strip.append(
          svg("rect", {
            class: "mark",
            x: WINDOW_WIDTH - width,
            y: top + offset + (last ? 2 : 62),
            width,
            height: 44,
          }),
        );
      }
    }
    if (last) {
      strip.append(
        svg("rect", { class: "mark", x: 0, y: top + 156, width: 18, height: 32 }),
      );
    }
  }

  const drum = svg(
    "svg",
    { x, y, width: WINDOW_WIDTH, height: WINDOW_HEIGHT, overflow: "hidden" },
    svg("rect", { class: "drum", width: WINDOW_WIDTH, height: WINDOW_HEIGHT }),
    strip,
    svg("rect", { fill: "url(#round)", width: WINDOW_WIDTH, height: WINDOW_HEIGHT }),
    svg("rect", { fill: "url(#side)", width: WINDOW_WIDTH, height: WINDOW_HEIGHT }),
  );
  return { drum, strip };
}

/** A teljes előlap a minta elrendezésével. */
function buildFace({ integerDigits, decimals, serial, code }) {
  const count = integerDigits + decimals;
  const width = 2 * MARGIN + (count - 1) * WINDOW_PITCH + WINDOW_WIDTH;
  const inner = width - 2 * MARGIN;
  const parts = [];
  let y = 30;

  if (serial) {
    const size = Math.min(120, inner / (serial.length * 0.66));
    const text = svg("text", {
      class: "serial",
      x: width / 2,
      y: y + size * 0.78,
      "font-size": size,
      "text-anchor": "middle",
    });
    text.textContent = serial;
    parts.push(text);
    y += size * 0.78 + 34;
  }

  if (code) {
    const { bars, width: modules } = barcode(code);
    if (modules) {
      const scale = inner / modules;
      const path = bars
        .map((bar) => `M${bar.x} 0h${bar.width}v116h-${bar.width}z`)
        .join("");
      parts.push(
        svg("path", {
          class: "barcode",
          d: path,
          transform: `translate(${MARGIN} ${y}) scale(${scale} 1)`,
        }),
      );
      y += 116 + 30;
    }
  }

  const strips = [];
  for (let i = 0; i < count; i++) {
    const x = MARGIN + i * WINDOW_PITCH;
    const { drum, strip } = buildDrum({
      x,
      y,
      red: i >= integerDigits,
      marks: i > 1 || i >= integerDigits,
      last: i === count - 1,
    });
    parts.push(
      svg("rect", {
        class: "frame",
        x: x - 3,
        y: y - 3,
        width: WINDOW_WIDTH + 6,
        height: WINDOW_HEIGHT + 6,
      }),
      drum,
    );
    strips.push(strip);
  }
  y += WINDOW_HEIGHT;

  if (decimals > 0) {
    // Négyzetes tizedesjel a fekete és a piros számjegyek között
    const gap = MARGIN + integerDigits * WINDOW_PITCH - (WINDOW_PITCH - WINDOW_WIDTH) / 2;
    parts.push(
      svg("rect", { class: "point", x: gap - 15, y: y + 22, width: 30, height: 30 }),
    );
  }
  const unit = svg("text", {
    class: "unit",
    x: width - MARGIN,
    y: y + 68,
    "font-size": 62,
    "text-anchor": "end",
  });
  unit.textContent = "m³";
  parts.push(unit);

  const height = y + 92;
  const face = svg(
    "svg",
    { viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" },
    svg(
      "defs",
      {},
      gradient("plate", true, [
        [0, "#cfc9c3", 1],
        [0.35, "#e6e1dc", 1],
        [1, "#d8d2cd", 1],
      ]),
      gradient("round", true, [
        [0, "#000", 0.5],
        [0.22, "#000", 0.08],
        [0.45, "#fff", 0.05],
        [0.75, "#000", 0.06],
        [1, "#000", 0.42],
      ]),
      gradient("side", false, [
        [0, "#000", 0.4],
        [0.08, "#000", 0.06],
        [0.9, "#000", 0],
        [1, "#000", 0.16],
      ]),
    ),
    svg("rect", { fill: "url(#plate)", width, height, rx: 22 }),
    ...parts,
  );
  return { face, strips };
}

const STYLE = `
  :host { display: block; height: 100%; }
  ha-card {
    box-sizing: border-box;
    height: 100%;
    padding: 12px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    overflow: hidden;
    cursor: pointer;
  }
  ha-card:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
  .name {
    flex: none;
    color: var(--primary-text-color);
    font-size: 16px;
    font-weight: 500;
    line-height: 1.3;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .message {
    flex: none;
    color: var(--error-color, #db4437);
    font-size: 14px;
    line-height: 1.4;
  }
  [hidden] { display: none; }
  .face { flex: 0 1 auto; min-height: 0; display: flex; justify-content: center; }
  .face > svg { display: block; width: 100%; height: auto; max-height: 100%; }
  .invalid .digit { visibility: hidden; }
  .serial, .unit {
    font-family: Arial, Helvetica, "Liberation Sans", sans-serif;
    fill: #45403c;
  }
  .serial { letter-spacing: 0.06em; stroke: #45403c; stroke-width: 2; }
  .unit { font-weight: 700; }
  .barcode { fill: #4a4541; }
  .frame { fill: #6d6762; }
  .drum { fill: #cbc6c2; }
  .digit path {
    fill: none;
    stroke: #1d1b1a;
    stroke-width: 17;
    stroke-linejoin: round;
  }
  .digit.red path { stroke: #a8172a; }
  .mark { fill: #211e1d; }
  .point { fill: #2a2624; }
`;

/* ------------------------------------------------------------------ */
/* Beállítások / Configuration                                         */
/* ------------------------------------------------------------------ */

const DEFAULTS = {
  language: DEFAULT_LANGUAGE,
  unit: "auto",
  offset: 0,
  integer_digits: 4,
  decimals: 2,
  show_name: true,
  show_barcode: true,
  smooth: true,
};

/** Kiegészíti az alapértékekkel és ellenőrzi a beállításokat. */
export function normalizeConfig(config) {
  const texts = textsFor(config?.language);
  if (!config || typeof config !== "object") throw new Error(texts.err_config);
  if (!config.entity || typeof config.entity !== "string") {
    throw new Error(texts.err_entity);
  }

  const result = { ...DEFAULTS };
  for (const [key, value] of Object.entries(config)) {
    // A szerkesztőben kiürített mező az alapértéket jelenti
    if (value !== undefined && value !== null && value !== "") result[key] = value;
  }

  const check = (name, valid, allowed) => {
    if (!valid) throw new Error(texts.err_option(name, allowed));
  };
  const integerBetween = (name, min, max) => {
    result[name] = Number(result[name]);
    const valid =
      Number.isInteger(result[name]) && result[name] >= min && result[name] <= max;
    check(name, valid, `${min}–${max}`);
  };

  check("language", LANGUAGES.includes(result.language), LANGUAGES.join(", "));
  check("unit", UNIT_OPTIONS.includes(result.unit), UNIT_OPTIONS.join(", "));
  integerBetween("integer_digits", 1, 8);
  integerBetween("decimals", 0, 3);
  result.offset = Number(result.offset);
  check("offset", Number.isFinite(result.offset), "m³");
  return result;
}

/** Az entitás állapotából köbméter vagy hibaüzenet. */
export function readMeter(stateObj, config) {
  const texts = textsFor(config.language);
  if (!stateObj) return { error: `${texts.not_found}: ${config.entity}` };
  if (stateObj.state === "unavailable" || stateObj.state === "unknown") {
    return { error: texts.unavailable };
  }
  const value = stateObj.state.trim() === "" ? NaN : Number(stateObj.state);
  if (!Number.isFinite(value)) return { error: texts.not_numeric };

  const unit =
    config.unit === "auto" ? stateObj.attributes.unit_of_measurement : config.unit;
  const converted = toCubicMetres(value, unit);
  if (converted === null) return { error: `${texts.unknown_unit}: ${unit}` };

  const cubicMetres = converted + config.offset;
  return cubicMetres < 0 ? { error: texts.negative } : { cubicMetres };
}

const isWaterSensor = (hass, entityId) =>
  entityId.startsWith("sensor.") &&
  hass?.states?.[entityId]?.attributes?.device_class === "water";

/* ------------------------------------------------------------------ */
/* Kártya / Card                                                       */
/* ------------------------------------------------------------------ */

const ANIMATION_MS = 900;

class VizoraCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._positions = [];
  }

  static getStubConfig(hass, entities = [], fallback = []) {
    const candidates = [...entities, ...fallback, ...Object.keys(hass?.states ?? {})];
    return { entity: candidates.find((id) => isWaterSensor(hass, id)) ?? "" };
  }

  static getConfigForm() {
    // Az assertConfig minden módosításkor megkapja a beállításokat, így a
    // szerkesztő feliratai követik a kártya választott nyelvét.
    let texts = textsFor(DEFAULT_LANGUAGE);
    return {
      schema: [
        {
          name: "entity",
          required: true,
          selector: { entity: { domain: ["sensor", "input_number", "number", "counter"] } },
        },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "name", selector: { text: {} } },
            { name: "serial", selector: { text: {} } },
            {
              name: "language",
              default: DEFAULT_LANGUAGE,
              selector: {
                select: {
                  mode: "dropdown",
                  options: [
                    { value: "hu", label: "Magyar" },
                    { value: "en", label: "English" },
                  ],
                },
              },
            },
            {
              name: "unit",
              default: DEFAULTS.unit,
              selector: {
                select: {
                  mode: "dropdown",
                  options: [
                    {
                      value: "auto",
                      get label() {
                        return texts.unit_auto;
                      },
                    },
                    { value: "L", label: "L" },
                    { value: "m³", label: "m³" },
                  ],
                },
              },
            },
            {
              name: "integer_digits",
              default: DEFAULTS.integer_digits,
              selector: { number: { min: 1, max: 8, step: 1, mode: "box" } },
            },
            {
              name: "decimals",
              default: DEFAULTS.decimals,
              selector: { number: { min: 0, max: 3, step: 1, mode: "box" } },
            },
          ],
        },
        {
          name: "offset",
          default: DEFAULTS.offset,
          selector: { number: { step: "any", mode: "box", unit_of_measurement: "m³" } },
        },
        { name: "show_name", default: DEFAULTS.show_name, selector: { boolean: {} } },
        { name: "show_barcode", default: DEFAULTS.show_barcode, selector: { boolean: {} } },
        { name: "smooth", default: DEFAULTS.smooth, selector: { boolean: {} } },
      ],
      computeLabel: (schema) => texts.form[schema.name],
      computeHelper: (schema) => texts.help[schema.name],
      assertConfig: (config) => {
        texts = textsFor(config?.language);
      },
    };
  }

  setConfig(config) {
    this._config = normalizeConfig(config);
    this._layout = undefined;
    this._stateObj = undefined;
    if (this._hass) this._update();
  }

  set hass(hass) {
    this._hass = hass;
    // Csak akkor rajzolunk újra, ha a vízóra entitása változott
    if (this._config && (!this._layout || hass.states[this._config.entity] !== this._stateObj)) {
      this._update();
    }
  }

  get hass() {
    return this._hass;
  }

  getCardSize() {
    const { serial, show_barcode: showBarcode, show_name: showName } = this._config ?? DEFAULTS;
    return 3 + (serial ? 1 : 0) + (showBarcode ? 1 : 0) + (showName ? 1 : 0);
  }

  getGridOptions() {
    // Sorok nélkül a magasság a számlap méretarányához igazodik
    return { columns: 12, min_columns: 6 };
  }

  disconnectedCallback() {
    cancelAnimationFrame(this._frame);
    // Megszakadt fordulás után a dobok ne maradjanak félúton
    if (this._target) this._place(this._target);
  }

  _update() {
    const config = this._config;
    const texts = textsFor(config.language);
    const stateObj = this._hass.states[config.entity];
    this._stateObj = stateObj;

    const { cubicMetres, error } = readMeter(stateObj, config);
    const positions = drumPositions(
      cubicMetres ?? 0,
      config.integer_digits,
      config.decimals,
      config.smooth,
    );

    const rebuilt = this._layout !== positions.length;
    if (rebuilt) this._build(positions.length);

    const name = config.name ?? stateObj?.attributes.friendly_name ?? "";
    this._name.textContent = name;
    this._name.hidden = !config.show_name || !name;
    this._message.textContent = error ?? "";
    this._message.hidden = !error;
    this._card.classList.toggle("invalid", Boolean(error));

    const reading = error
      ? error
      : `${new Intl.NumberFormat(config.language, { maximumFractionDigits: 3 }).format(cubicMetres)} m³`;
    this._card.setAttribute("aria-label", [name || texts.reading, reading].join(": "));

    if (error) {
      this._wasInvalid = true;
      return;
    }
    this._rollTo(positions, !rebuilt && !this._wasInvalid, cubicMetres < this._reading);
    this._wasInvalid = false;
    this._reading = cubicMetres;
  }

  _build(count) {
    const config = this._config;
    const { face, strips } = buildFace({
      integerDigits: count - config.decimals,
      decimals: config.decimals,
      serial: config.serial ? String(config.serial).trim() : "",
      code: config.show_barcode ? String(config.serial ?? config.entity) : "",
    });

    const style = document.createElement("style");
    style.textContent = STYLE;
    this._card = document.createElement("ha-card");
    this._card.tabIndex = 0;
    this._card.setAttribute("role", "button");
    this._card.addEventListener("click", () => this._showMoreInfo());
    this._card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this._showMoreInfo();
      }
    });
    this._name = document.createElement("div");
    this._name.className = "name";
    this._message = document.createElement("div");
    this._message.className = "message";
    const wrapper = document.createElement("div");
    wrapper.className = "face";
    wrapper.append(face);
    this._card.append(this._name, wrapper, this._message);
    this.shadowRoot.replaceChildren(style, this._card);

    this._strips = strips;
    this._layout = count;
  }

  _place(positions) {
    this._positions = positions;
    positions.forEach((position, index) => {
      this._strips[index]?.setAttribute(
        "transform",
        `translate(0 ${(-((position + 10) % 10) * DIGIT_PITCH).toFixed(2)})`,
      );
    });
  }

  _rollTo(target, animate, backwards) {
    cancelAnimationFrame(this._frame);
    this._target = target;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduced || !this.isConnected) {
      this._place(target);
      return;
    }

    // A dobok előre fordulnak, mint a valódi órában; vissza csak csökkenő állásnál
    const from = this._positions.map((position) => position % 10);
    const distance = target.map((position, index) => {
      const forward = (position - from[index] + 10) % 10;
      return backwards && forward ? forward - 10 : forward;
    });
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, Math.max(0, (now - start) / ANIMATION_MS));
      if (progress === 1) {
        this._place(target);
        return;
      }
      const eased = 1 - (1 - progress) ** 3;
      this._place(from.map((position, index) => position + distance[index] * eased));
      this._frame = requestAnimationFrame(step);
    };
    this._frame = requestAnimationFrame(step);
  }

  _showMoreInfo() {
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        bubbles: true,
        composed: true,
        detail: { entityId: this._config.entity },
      }),
    );
  }
}

if (!customElements.get(CARD_TYPE)) {
  customElements.define(CARD_TYPE, VizoraCard);

  window.customCards = window.customCards || [];
  window.customCards.push({
    type: CARD_TYPE,
    name: TEXTS[DEFAULT_LANGUAGE].card_name,
    description: TEXTS[DEFAULT_LANGUAGE].card_description,
    preview: true,
    documentationURL: "https://github.com/LouiS22/vizora-card",
    getEntitySuggestion: (hass, entityId) =>
      isWaterSensor(hass, entityId)
        ? { config: { type: `custom:${CARD_TYPE}`, entity: entityId } }
        : null,
  });
}
