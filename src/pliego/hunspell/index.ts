// Cargador de Hunspell (WebAssembly). Reemplaza al paquete hunspell-asm 4.0.2, sin versiones nuevas,
// que arrastraba un nanoid con fallas de seguridad conocidas. El binario es el mismo (runtime.js).
import runtime from "./runtime.js";

const DIR = "/pliego";
const TIMEOUT = 3000;

function start(): Promise<any> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Hunspell no arrancó a tiempo")), TIMEOUT);
    const fail = (reason: unknown) => { clearTimeout(timer); reject(reason instanceof Error ? reason : new Error(String(reason))); };
    try {
      // el módulo de Emscripten tiene un `then` propio: se envuelve para que la promesa no lo siga
      const module = runtime({ onAbort: fail, onRuntimeInitialized: () => { clearTimeout(timer); resolve({ module }); } });
    } catch (e) { fail(e); }
  });
}

export async function loadModule() {
  const { module } = await start();
  const { cwrap, FS, allocateUTF8, _free } = module;
  const create = cwrap("Hunspell_create", "number", ["number", "number"]);
  const spell = cwrap("Hunspell_spell", "number", ["number", "number"]);
  FS.mkdir(DIR);
  return {
    mountBuffer(contents: Uint8Array, name: string): string {
      const path = `${DIR}/${name}`;
      FS.writeFile(path, contents, { encoding: "binary" });
      return path;
    },
    create(aff: string, dic: string) {
      const affPtr = allocateUTF8(aff), dicPtr = allocateUTF8(dic);
      const handle = create(affPtr, dicPtr);
      _free(affPtr); _free(dicPtr);
      return {
        spell(word: string): boolean {
          const ptr = allocateUTF8(word.normalize());
          try { return !!spell(handle, ptr); } finally { _free(ptr); }
        },
      };
    },
  };
}
