/**
 * Guards run before untrusted HTML reaches the parser. domutils (through cheerio) has known denial-of-service
 * problems with very deeply nested or very wide documents (GHSA-42h4-gpjh-8xhf and related advisories), and the
 * fixed domutils does not work with cheerio yet. Real pages are nowhere near these limits: a deep page nests
 * 40 to 80 elements and a heavy one has tens of thousands of elements. Anything past a limit is cut off before
 * parsing, and the page record says so.
 */
export const MAX_DEPTH = 400;
export const MAX_ELEMENTS = 100_000;

/** Elements that never have children. */
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr", "keygen", "frame", "basefont", "bgsound", "command"]);
/**
 * Elements whose end tag may be left out, and the open elements a new one implicitly closes, as the parser does:
 * a new <li> closes an open <li>, a new <tr> closes an open <td> and <tr>, and so on, up to the list or table.
 */
const ROW = ["tr", "td", "th"];
const IMPLIED_END: Record<string, string[]> = {
  p: ["p"],
  li: ["li"],
  dt: ["dt", "dd"],
  dd: ["dt", "dd"],
  option: ["option"],
  optgroup: ["optgroup", "option"],
  tr: ROW,
  td: ["td", "th"],
  th: ["td", "th"],
  thead: ["thead", "tbody", "tfoot", ...ROW],
  tbody: ["thead", "tbody", "tfoot", ...ROW],
  tfoot: ["thead", "tbody", "tfoot", ...ROW],
  colgroup: ["colgroup"],
  caption: ["caption"],
  rb: ["rb", "rt", "rtc", "rp"],
  rt: ["rb", "rt", "rp"],
  rtc: ["rb", "rt", "rtc", "rp"],
  rp: ["rb", "rt", "rp"],
};
/** Containers an implied end never reaches past. */
const SCOPE = new Set(["ul", "ol", "dl", "table", "select", "menu", "datalist", "ruby", "html", "body"]);
/** Elements whose content is raw text, skipped to their end tag. */
const RAW_TEXT = new Set(["script", "style", "textarea", "title", "xmp", "iframe", "noembed", "noframes", "plaintext"]);

export interface LimitedHtml {
  html: string;
  /** Why the HTML was cut, if it was. */
  limited?: string;
}

const isNameStart = (c: number) => (c >= 97 && c <= 122) || (c >= 65 && c <= 90);
const isNameChar = (c: number) => isNameStart(c) || (c >= 48 && c <= 57) || c === 45 || c === 58 || c === 95;

/**
 * One linear pass over the markup that tracks open elements the way a parser would (a close tag pops back to
 * its matching open element; stray close tags are ignored), and cuts the HTML where nesting or the element count
 * passes its limit.
 */
export function limitHtml(html: string, maxDepth = MAX_DEPTH, maxElements = MAX_ELEMENTS): LimitedHtml {
  const stack: string[] = [];
  let elements = 0;
  let i = 0;
  const n = html.length;
  // ASCII lower-cased once, for finding raw-text end tags in any case. Same length as html, so indexes line up.
  const lower = html.replace(/[A-Z]/g, (ch) => ch.toLowerCase());
  while (i < n) {
    const lt = html.indexOf("<", i);
    if (lt < 0 || lt + 1 >= n) break;
    const c = html.charCodeAt(lt + 1);
    if (c === 33) {
      // <!-- comment -->, <!DOCTYPE>, <![CDATA[ ]]>
      const end = html.startsWith("<!--", lt) ? html.indexOf("-->", lt + 4) : html.indexOf(">", lt + 2);
      if (end < 0) break;
      i = end + (html.startsWith("<!--", lt) ? 3 : 1);
      continue;
    }
    const closing = c === 47;
    let j = lt + (closing ? 2 : 1);
    if (j >= n || !isNameStart(html.charCodeAt(j))) {
      i = lt + 1;
      continue;
    }
    const nameStart = j;
    while (j < n && isNameChar(html.charCodeAt(j))) j++;
    const name = html.slice(nameStart, j).toLowerCase();
    const gt = html.indexOf(">", j);
    if (gt < 0) break;
    const selfClosing = html.charCodeAt(gt - 1) === 47;
    i = gt + 1;

    if (closing) {
      const at = stack.lastIndexOf(name);
      if (at >= 0) stack.length = at;
      continue;
    }
    if (++elements > maxElements) return { html: html.slice(0, lt), limited: `more than ${maxElements.toLocaleString("en-GB")} elements; the rest of the page was not read` };
    if (RAW_TEXT.has(name)) {
      const end = lower.indexOf(`</${name}`, i);
      i = end < 0 ? n : end;
      continue;
    }
    if (VOID.has(name) || selfClosing) continue;
    const closes = IMPLIED_END[name];
    if (closes) {
      for (let k = stack.length - 1; k >= 0; k--) {
        if (SCOPE.has(stack[k])) break;
        if (closes.includes(stack[k])) {
          stack.length = k;
          break;
        }
      }
    }
    stack.push(name);
    if (stack.length > maxDepth) return { html: html.slice(0, lt), limited: `elements nested more than ${maxDepth} deep; the rest of the page was not read` };
  }
  return { html };
}
