import { zipSync, strToU8 } from "fflate";
import { expect, test } from "vitest";
import { tokens } from "../pliego/engine/contentStream";
import { detectApp } from "../pliego/engine/fixes";
import { parseDocx } from "../pliego/engine/original";
import * as scan from "../pliego/engine/scan";

const N = 300_000;
// Con los patrones anteriores cada uno de estos textos tardaba minutos o más.
const cases: [string, () => unknown][] = [
  ["palabra larguísima", () => scan.noteCall("a".repeat(N))],
  ["título XMP sin cierre", () => scan.hasXmpTitle("<dc:title>" + "<rdf:li>a".repeat(N))],
  ["etiquetas XMP sin terminar", () => scan.hasXmpTitle("<dc:title>" + "<rdf:li".repeat(N))],
  ["puntos conductores", () => scan.tocEntry("a" + ".".repeat(N) + "b")],
  ["comillas sin cerrar", () => scan.nestedQuotes("«“".repeat(N))],
  [
    "comentario con comillas",
    () => scan.quotedReplacement('"' + " ".repeat(N) + '" por '.repeat(N / 10)),
  ],
  ["programa de origen", () => detectApp("Microsoft".repeat(N), "")],
  ...[
    "<w:p>",
    "<w:r>",
    "<w:t>",
    "<w:del>",
    "<w:p",
    "<w:br ",
    "<mc:Fallback>",
    "<w:footnoteReference ",
  ].map((tag): [string, () => unknown] => [
    `Word con ${tag} repetido`,
    () => {
      const body = `<w:p><w:r><w:t>hola</w:t>${tag.repeat(N)}`;
      return [body, `${body}</w:r></w:p>`].map((x) =>
        parseDocx(zipSync({ "word/document.xml": strToU8(x) })),
      );
    },
  ]),
];

test.each(cases)("un archivo armado a propósito no cuelga la revisión: %s", (_name, run) => {
  const start = performance.now();
  run();
  expect(performance.now() - start).toBeLessThan(2000);
});

test("las búsquedas siguen reconociendo los casos normales", () => {
  expect(scan.noteCall("palabra12.")?.[1]).toBe("12");
  expect(scan.noteCall("1984")).toBeNull();
  expect(
    scan.hasXmpTitle('<dc:title><rdf:Alt><rdf:li xml:lang="x">Libro</rdf:li></rdf:Alt></dc:title>'),
  ).toBe(true);
  expect(scan.hasXmpTitle("<dc:title><rdf:li></rdf:li></dc:title>")).toBe(false);
  expect(scan.tocEntry("Capítulo uno ..... 23")).toEqual({ title: "Capítulo uno", folio: 23 });
  expect(scan.quotedReplacement("«casa» por «caza»")).toBe("caza");
  expect(scan.nestedQuotes("«dijo “hola” ayer»")).toBe(true);
});

test("una imagen en línea sin datos no deja la lectura de la página dando vueltas", () => {
  const read = tokens("EI q Q BI /W 1 ");
  const seen: string[] = [];
  for (let i = 0; i < 20; i++) {
    const next = read.next();
    if (next.done) break;
    seen.push(next.value);
  }
  expect(seen).toEqual(["EI", "q", "Q"]);
  expect([...tokens("q BI /W 1 ID x EI Q")]).toEqual(["q", "Q"]);
});
