const MAX_SVG_BYTES = 64 * 1024;
const MAX_ELEMENT_COUNT = 512;
const MAX_ATTRIBUTE_COUNT = 2048;

const ALLOWED_ELEMENTS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
]);

const ALLOWED_ATTRIBUTES = new Set([
  'xmlns',
  'width',
  'height',
  'viewBox',
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-opacity',
  'fill-opacity',
  'opacity',
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
]);

const STANDARD_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

const FORBIDDEN_VALUE_PATTERNS = [
  /url\s*\(/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:/i,
  /https?:\/\//i,
  /expression\s*\(/i,
];

const NUMBER_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const LENGTH_RE = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?(?:px)?$/;
const COLOR_RE = /^(?:none|currentColor|#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?)$/;
const PATH_DATA_RE = /^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\sEe]+$/;
const POINTS_RE = /^[0-9.,+\-\sEe]+$/;
const DASHARRAY_RE = /^(?:none|[0-9.,+\-\sEe]+)$/;

export type ValidatedSvg = {
  viewBox: string;
  comments: string[];
  elementCount: number;
};

function decodeText(raw: string): string {
  return raw.replace(/&([a-zA-Z0-9#x]+);/g, (full, name: string) => {
    const standard = STANDARD_ENTITIES[name];
    if (standard !== undefined) return standard;
    throw new Error(`Unsupported XML entity: ${full}`);
  });
}

function validateViewBox(value: string): string {
  const parts = value.trim().split(/[\s,]+/);
  if (parts.length !== 4) throw new Error(`Invalid viewBox: ${value}`);
  const nums = parts.map((part) => {
    if (!NUMBER_RE.test(part)) throw new Error(`Invalid viewBox number: ${part}`);
    return Number(part);
  });
  const width = nums[2] ?? 0;
  const height = nums[3] ?? 0;
  if (!nums.every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new Error(`Invalid viewBox dimensions: ${value}`);
  }
  return parts.join(' ');
}

function validateAttributeValue(name: string, rawValue: string): string {
  const value = decodeText(rawValue);
  const lowerName = name.toLowerCase();
  if (
    lowerName.startsWith('on') ||
    lowerName === 'style' ||
    lowerName === 'href' ||
    lowerName === 'xlink:href' ||
    lowerName.startsWith('xmlns:')
  ) {
    throw new Error(`Forbidden SVG attribute: ${name}`);
  }
  if (!ALLOWED_ATTRIBUTES.has(name)) {
    throw new Error(`Disallowed SVG attribute: ${name}`);
  }
  if (name === 'xmlns') {
    if (value !== 'http://www.w3.org/2000/svg') {
      throw new Error(`Unexpected SVG namespace: ${value}`);
    }
    return value;
  }
  for (const pattern of FORBIDDEN_VALUE_PATTERNS) {
    if (pattern.test(value)) {
      throw new Error(`Forbidden value in attribute ${name}`);
    }
  }
  switch (name) {
    case 'viewBox':
      return validateViewBox(value);
    case 'width':
    case 'height':
      if (!LENGTH_RE.test(value.trim()) || parseFloat(value) <= 0) {
        throw new Error(`Invalid ${name}: ${value}`);
      }
      break;
    case 'fill':
    case 'stroke':
      if (!COLOR_RE.test(value.trim())) {
        throw new Error(`Invalid ${name} color: ${value}`);
      }
      break;
    case 'stroke-linecap':
      if (!['butt', 'round', 'square'].includes(value.trim())) {
        throw new Error(`Invalid stroke-linecap: ${value}`);
      }
      break;
    case 'stroke-linejoin':
      if (!['miter', 'round', 'bevel'].includes(value.trim())) {
        throw new Error(`Invalid stroke-linejoin: ${value}`);
      }
      break;
    case 'stroke-dasharray':
      if (!DASHARRAY_RE.test(value.trim())) {
        throw new Error(`Invalid stroke-dasharray: ${value}`);
      }
      break;
    case 'd':
      if (!PATH_DATA_RE.test(value.trim())) {
        throw new Error('Invalid path data');
      }
      break;
    case 'points':
      if (!POINTS_RE.test(value.trim())) {
        throw new Error('Invalid points attribute');
      }
      break;
    default:
      if (!NUMBER_RE.test(value.trim())) {
        throw new Error(`Invalid numeric attribute ${name}: ${value}`);
      }
      break;
  }
  return value;
}

function skipWhitespace(input: string, pos: number): number {
  let index = pos;
  while (index < input.length && /\s/.test(input[index] ?? '')) index++;
  return index;
}

/** Strict non-validating XML parser for SVG allowlist checking without DTD or external entities. */
export function validateSvg(raw: string): ValidatedSvg {
  if (typeof raw !== 'string') throw new TypeError('SVG content must be a string');
  if (Buffer.byteLength(raw, 'utf8') > MAX_SVG_BYTES) {
    throw new Error(`SVG exceeds ${MAX_SVG_BYTES} byte limit`);
  }
  for (let i = 0; i < raw.length; i++) {
    const code = raw.charCodeAt(i);
    if (code === 0 || (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d)) {
      throw new Error('SVG contains forbidden control character');
    }
  }

  let pos = 0;
  if (raw.charCodeAt(0) === 0xfeff) pos = 1;

  const stack: string[] = [];
  const comments: string[] = [];
  let rootSeen = false;
  let rootViewBox: string | null = null;
  let elementCount = 0;
  let attributeCount = 0;

  while (pos < raw.length) {
    const lt = raw.indexOf('<', pos);
    if (lt === -1) {
      const trailing = raw.slice(pos).trim();
      if (trailing.length > 0) throw new Error('Unexpected trailing text outside SVG root');
      break;
    }

    const textBetween = raw.slice(pos, lt);
    if (textBetween.trim().length > 0) {
      throw new Error('SVG contains unexpected character data');
    }

    if (raw.startsWith('<!--', lt)) {
      const end = raw.indexOf('-->', lt + 4);
      if (end === -1) throw new Error('Unterminated XML comment');
      const commentBody = raw.slice(lt + 4, end);
      if (commentBody.includes('--')) throw new Error('XML comment cannot contain "--"');
      comments.push(commentBody);
      pos = end + 3;
      continue;
    }

    if (raw.startsWith('<?', lt)) {
      if (rootSeen) throw new Error('Processing instruction is not allowed after root element');
      const end = raw.indexOf('?>', lt + 2);
      if (end === -1) throw new Error('Unterminated XML declaration');
      const pi = raw.slice(lt + 2, end).trim();
      if (!/^xml\s+version=["']1\.[01]["'](?:\s+encoding=["'][A-Za-z0-9._-]+["'])?$/i.test(pi)) {
        throw new Error('Disallowed XML processing instruction');
      }
      pos = end + 2;
      continue;
    }

    if (raw.startsWith('<!', lt)) {
      throw new Error('DOCTYPE, ENTITY, and CDATA declarations are forbidden');
    }

    if (raw.startsWith('</', lt)) {
      const gt = raw.indexOf('>', lt + 2);
      if (gt === -1) throw new Error('Unterminated closing tag');
      const closeName = raw.slice(lt + 2, gt).trim();
      const expected = stack.pop();
      if (expected !== closeName) {
        throw new Error(`Mismatched closing tag </${closeName}>`);
      }
      pos = gt + 1;
      continue;
    }

    if (rootSeen && stack.length === 0) {
      throw new Error('Multiple root elements are not allowed');
    }

    let cursor = lt + 1;
    const nameMatch = /^[a-zA-Z][a-zA-Z0-9:-]*/.exec(raw.slice(cursor));
    if (!nameMatch) throw new Error('Invalid XML element name');
    const tagName = nameMatch[0];
    cursor += tagName.length;

    if (!ALLOWED_ELEMENTS.has(tagName)) {
      throw new Error(`Disallowed SVG element: <${tagName}>`);
    }
    if (!rootSeen) {
      if (tagName !== 'svg') throw new Error(`Root element must be <svg>, got <${tagName}>`);
      rootSeen = true;
    } else if (tagName === 'svg') {
      throw new Error('Nested <svg> elements are not allowed');
    }

    elementCount++;
    if (elementCount > MAX_ELEMENT_COUNT) {
      throw new Error(`SVG exceeds ${MAX_ELEMENT_COUNT} element limit`);
    }

    const seenAttrs = new Set<string>();
    let selfClosing = false;
    let currentViewBox: string | null = null;

    while (cursor < raw.length) {
      cursor = skipWhitespace(raw, cursor);
      if (raw.startsWith('/>', cursor)) {
        selfClosing = true;
        cursor += 2;
        break;
      }
      if (raw[cursor] === '>') {
        cursor += 1;
        break;
      }
      const attrMatch = /^([a-zA-Z][a-zA-Z0-9:-]*)\s*=/.exec(raw.slice(cursor));
      if (!attrMatch) throw new Error(`Malformed attribute in <${tagName}>`);
      const attrName = attrMatch[1];
      if (!attrName) throw new Error(`Malformed attribute in <${tagName}>`);
      if (seenAttrs.has(attrName)) throw new Error(`Duplicate attribute ${attrName}`);
      seenAttrs.add(attrName);
      attributeCount++;
      if (attributeCount > MAX_ATTRIBUTE_COUNT) {
        throw new Error(`SVG exceeds ${MAX_ATTRIBUTE_COUNT} attribute limit`);
      }

      cursor += attrMatch[0].length;
      cursor = skipWhitespace(raw, cursor);
      const quote = raw[cursor];
      if (quote !== '"' && quote !== "'") {
        throw new Error(`Unquoted attribute value for ${attrName}`);
      }
      cursor++;
      const endQuote = raw.indexOf(quote, cursor);
      if (endQuote === -1) throw new Error(`Unterminated attribute ${attrName}`);
      const attrValue = raw.slice(cursor, endQuote);
      if (attrValue.includes('<')) throw new Error(`Invalid "<" in attribute ${attrName}`);
      const normalizedValue = validateAttributeValue(attrName, attrValue);
      if (tagName === 'svg' && attrName === 'viewBox') {
        currentViewBox = normalizedValue;
      }
      cursor = endQuote + 1;
    }

    if (tagName === 'svg') {
      if (!currentViewBox) throw new Error('Root <svg> must define a valid viewBox');
      rootViewBox = currentViewBox;
    }

    if (!selfClosing) {
      stack.push(tagName);
    }
    pos = cursor;
  }

  if (!rootSeen || !rootViewBox) throw new Error('Missing root <svg> element');
  if (stack.length > 0) throw new Error(`Unclosed XML element: <${stack.at(-1)}>`);

  return { viewBox: rootViewBox, comments, elementCount };
}
