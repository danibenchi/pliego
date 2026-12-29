import { gunzipSync } from "fflate";
import { expect, test } from "vitest";
import { AFF, DIC } from "../pliego/assets/dict/es";
import { loadModule } from "../pliego/hunspell";

const unpack = (s: string) => gunzipSync(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

test("el corrector acepta palabras bien escritas y rechaza las mal escritas", async () => {
  const f = await loadModule();
  const h = f.create(f.mountBuffer(unpack(AFF), "es.aff"), f.mountBuffer(unpack(DIC), "es.dic"));
  expect(["imprenta", "canción", "libros"].map(h.spell)).toEqual([true, true, true]);
  expect(["inprenta", "cancionn", "livros"].map(h.spell)).toEqual([false, false, false]);
});
