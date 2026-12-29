// Búsquedas sobre texto que viene del archivo del usuario. Un PDF o un Word armado a propósito puede
// traer una palabra, un renglón o un XML larguísimo: estas búsquedas recorren el texto una sola vez,
// porque una expresión regular con tramos libres superpuestos puede colgar la revisión.

/** ¿El XMP trae un título con texto (dc:title › rdf:li)? */
export function hasXmpTitle(xmp: string): boolean {
  const title = xmp.indexOf("<dc:title>"), lastClose = xmp.lastIndexOf("</rdf:li>");
  if (title < 0) return false;
  let li = xmp.indexOf("<rdf:li", title);
  while (li >= 0) {
    const gt = xmp.indexOf(">", li); if (gt < 0) return false;
    let i = gt + 1; while (i < xmp.length && /\s/.test(xmp[i])) i++;
    if (i >= lastClose) return false;
    if (xmp[i] !== "<") return true;
    li = xmp.indexOf("<rdf:li", i);
  }
  return false;
}

/** Número de una llamada de nota pegada al final de una palabra («palabra12», «palabra».3»). */
export const noteCall = (word: string): RegExpMatchArray | null =>
  word.match(/(?:\p{L}{2}|[)\]»”’"])[.,;:!?»”’")\]—–]{0,3}(\d{1,3})[.,;:—–)]{0,2}$/u);

const LEADER = /[\s.·…_\-–]/;
/** Saca los puntos conductores del final. */
export function trimLeaders(s: string): string {
  let i = s.length; while (i > 0 && LEADER.test(s[i - 1])) i--;
  return s.slice(0, i);
}
/** Entrada de índice: título (dos caracteres o más), puntos conductores y número de página. */
export function tocEntry(s: string): { title: string; folio: number } | null {
  const num = s.match(/\d{1,4}$/); if (!num) return null;
  const head = s.slice(0, num.index), title = trimLeaders(head);
  return title.length < head.length && head.length > 2 ? { title: title.trim(), folio: parseInt(num[0]) } : null;
}

/** ¿Hay comillas inglesas dentro de angulares («… “…” …»)? */
export function nestedQuotes(s: string): boolean {
  let open = false;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "«") open = true;
    else if (s[i] === "»") open = false;
    else if (s[i] === "“" && open) { const c = s.indexOf("”", i + 1); return c >= 0 && s.indexOf("»", c + 1) >= 0; }
  }
  return false;
}

const BREAK = /[\n\r\u2028\u2029]/;
/** Comentario del tipo «esto» por «aquello»: devuelve el texto nuevo, o null si no tiene esa forma. */
export function quotedReplacement(s: string): string | null {
  const mid = /[»"”']\s*(?:por|→|->|=>|>)\s*[«"“']/g;
  let m: RegExpExecArray | null;
  while ((m = mid.exec(s))) {
    let i = m.index - 2; let any = false; // entre comillas tiene que haber algo más que saltos de línea
    for (; i >= 0; i--) { any ||= !BREAK.test(s[i + 1]); if (any && /[«"“']/.test(s[i])) break; }
    const from = m.index + m[0].length;
    mid.lastIndex = from - 1; // la comilla que abre puede ser la que cierra el siguiente
    if (i < 0 || BREAK.test(s.slice(i + 1, m.index).trim())) continue;
    let e = from; while (e < s.length && !/[»"”']/.test(s[e])) e++;
    if (e >= s.length) return null;
    const next = s.slice(from, e).trim();
    if (!BREAK.test(next)) return next;
  }
  return null;
}

/** Parte de un XML hasta el último cierre dado: después no puede haber ningún bloque completo. */
export const upToLast = (xml: string, close: string): string => {
  const i = xml.lastIndexOf(close);
  return i < 0 ? "" : xml.slice(0, i + close.length);
};
/** Quita los bloques completos que empiezan con `open` y terminan en `close`. */
export function dropBlocks(xml: string, open: RegExp, close: string): string {
  const out: string[] = []; let at = 0, m: RegExpExecArray | null;
  const re = new RegExp(open.source, "g");
  while ((m = re.exec(xml))) {
    const c = xml.indexOf(close, m.index + m[0].length); if (c < 0) break;
    out.push(xml.slice(at, m.index)); at = re.lastIndex = c + close.length;
  }
  out.push(xml.slice(at)); return out.join("");
}
