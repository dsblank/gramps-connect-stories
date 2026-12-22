import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Feature } from "geojson";
import { edtfToTimespan, shapesInYear, shapeTimespan, timespanToEdtf } from "../shapeDates.js";
import { assembleForSaving, prepareForEditing, type SavedPart } from "../mapEdit/index.js";
import { shapeDateText } from "../editor/dates.js";

const shape = (name: string | undefined, begin?: string, end?: string): Feature => ({
  type: "Feature",
  geometry: { type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] },
  properties: { ...(name ? { name } : {}), ...(begin || end ? { timespan: { begin, end } } : {}) },
});

describe("shapesInYear", () => {
  const county = [
    shape("APPLING (1818-12-15)", "1818-12-15", "1819-12-13"),
    shape("APPLING (1819-12-14)", "1819-12-14", "1824-12-14"),
    shape("APPLING (1824-12-15)", "1824-12-15", "2000-12-31"),
  ];
  const at = (year: number | null, features = county) => shapesInYear(features, year).map(Number).join("");

  it("shows one version of a boundary per year, the new one in the year it changed", () => {
    assert.equal(at(1817), "000");
    assert.equal(at(1818), "100");
    assert.equal(at(1819), "010");
    assert.equal(at(1821), "010");
    assert.equal(at(1824), "001");
    assert.equal(at(1900), "001");
  });

  it("shows only the last version on a map of no particular year", () => {
    assert.equal(at(null), "001");
  });

  it("always shows a shape with no dates, or none that can be read", () => {
    const odd = { ...shape("Farm"), properties: { timespan: { begin: "", end: "long ago" } } };
    assert.equal(at(1500, [shape("Farm"), shape(undefined), odd]), "111");
  });

  it("handles open ends, and versions dated by year alone", () => {
    assert.equal(at(1900, [shape("A", "1850"), shape("B", undefined, "1850")]), "10");
    assert.equal(at(1860, [shape("Farm", "1850", "1860"), shape("Farm", "1860", "1870")]), "01");
    assert.equal(at(1855, [shape("Fair", "1855", "1855"), shape("Fair", "1855", "1855")]), "11");
  });

  it("doesn't take different shapes for versions of each other", () => {
    assert.equal(at(null, [shape("Camp", "1863", "1863"), shape("Fort", "1864", "1870")]), "11");
    assert.equal(at(null, [shape(undefined, "1863", "1863"), shape(undefined, "1864", "1870")]), "11");
    // Same name, but in use at the same time.
    assert.equal(at(1865, [shape("Field", "1850", "1900"), shape("Field", "1860", "1920")]), "11");
  });
});

describe("a shape's dates as text", () => {
  it("goes to EDTF and back", () => {
    for (const span of [{ begin: "1819-12-14", end: "1824-12-14" }, { begin: "1850" }, { end: "1850-03" }]) {
      assert.deepEqual(edtfToTimespan(timespanToEdtf(span)), span);
    }
    assert.deepEqual(edtfToTimespan("1850~"), { begin: "1850", end: "1850" });
    assert.deepEqual(edtfToTimespan("[1850..1860]"), { begin: "1850", end: "1860" });
    assert.equal(edtfToTimespan("spring"), undefined);
    assert.equal(edtfToTimespan("../.."), undefined);
  });

  it("reads the example in each language's hint", async () => {
    const examples = { en: "from 1850 to 1880", de: "von 1850 bis 1880", es: "de 1850 a 1880", fr: "de 1850 à 1880", nl: "van 1850 tot 1880" };
    for (const [language, example] of Object.entries(examples)) {
      const { parse } = await shapeDateText(language);
      assert.deepEqual(edtfToTimespan(parse(example)), { begin: "1850", end: "1880" }, language);
    }
  });

  it("reads back what it shows, in English and German", async () => {
    for (const language of [undefined, "de"]) {
      const text = await shapeDateText(language);
      for (const span of [{ begin: "1819-12-14", end: "1824-12-14" }, { begin: "1850" }, { end: "1850" }, { begin: "1850", end: "1850" }]) {
        assert.deepEqual(edtfToTimespan(text.parse(text.format(span))), span, `${language}: ${text.format(span)}`);
      }
      assert.equal(text.parse("no idea"), undefined);
    }
  });
});

describe("a shape's dates in the map editor", () => {
  const original = shape("Ross", "1803-05-01T00:00:00Z", "1810");
  const saveWith = (change: Partial<SavedPart>) => {
    const session = prepareForEditing([original]);
    const saved = session.parts.map(({ mode: _mode, ...part }) => ({ ...part, ...change }));
    return assembleForSaving(session, saved)[0];
  };

  it("keeps them exactly while unchanged, and saves a change or removal", () => {
    assert.deepEqual(saveWith({}).properties?.timespan, original.properties?.timespan);
    assert.deepEqual(shapeTimespan(saveWith({ dates: "1805/.." })), { begin: "1805" });
    assert.equal("timespan" in saveWith({ dates: undefined }).properties!, false);
  });

  it("keeps those of a shape the editor can't change", () => {
    const holed = shape("Ross", "1803", "1810");
    (holed.geometry as { coordinates: number[][][] }).coordinates.push([[0.4, 0.2], [0.6, 0.2], [0.6, 0.4], [0.4, 0.2]]);
    const session = prepareForEditing([holed]);
    assert.equal(session.locked.size, 1);
    assert.deepEqual(assembleForSaving(session, [])[0].properties?.timespan, { begin: "1803", end: "1810" });
  });

  it("saves the dates given to a newly drawn shape", () => {
    const session = prepareForEditing([]);
    const [drawn] = assembleForSaving(session, [{ geometry: { type: "Point", coordinates: [0, 0] }, dates: "1850/1850" }]);
    assert.deepEqual(drawn.properties, { timespan: { begin: "1850", end: "1850" } });
  });
});
