// Split only the schema-1 notes array. Native JSON.parse validates each value and
// the complete outer object; no record is retained between file passes.
async function scanBackup(file, visit, check) {
  const problem = (backup) => Object.assign(Error(), { backup });
  const parse = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      throw problem('invalid');
    }
  };
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let shell = '',
    value = '',
    key = '',
    keyToken = '',
    previous = '',
    depth = 0,
    quoted = false,
    escaped = false,
    keyQuoted = false,
    inNotes = false,
    found = false,
    afterComma = false,
    count = 0;
  const accept = async () => {
    const note = parse(value);
    value = '';
    // Account for the actual compact REST envelope, including UTF-8 expansion.
    if (new TextEncoder().encode(JSON.stringify({ schema: 1, notes: [note] })).length > 5000000)
      throw problem('tooLarge');
    check();
    await visit(note, ++count);
  };
  for (let offset = 0; offset < file.size; offset += 65536) {
    check();
    const end = Math.min(offset + 65536, file.size);
    let buffer, chunk;
    try {
      buffer = await file.slice(offset, end).arrayBuffer();
    } catch {
      check();
      throw problem('unreadable');
    }
    check();
    try {
      chunk = decoder.decode(buffer, { stream: end < file.size });
    } catch {
      throw problem('invalid');
    }
    check();
    for (const char of chunk) {
      if (inNotes && !quoted && depth === 2 && (char === ',' || char === ']')) {
        if (/[^ \t\r\n]/.test(value)) await accept();
        else if (char === ',' || afterComma) throw problem('invalid');
        if (char === ',') {
          afterComma = true;
          continue;
        }
        inNotes = false;
        depth--;
        shell += ']';
        previous = ']';
        continue;
      }
      if (inNotes) {
        value += char;
        if (value.length > 5000000) throw problem('tooLarge');
        if (!/[ \t\r\n]/.test(char)) afterComma = false;
      } else {
        shell += char;
        if (shell.length > 5000000) throw problem('invalid');
      }
      if (quoted) {
        if (keyQuoted) keyToken += char;
        if (escaped) escaped = false;
        else if (char === '\\') escaped = true;
        else if (char === '"') {
          quoted = false;
          if (keyQuoted) {
            key = parse(keyToken);
            keyQuoted = false;
          }
        }
        continue;
      }
      if (char === '"') {
        quoted = true;
        if (!inNotes && depth === 1 && (previous === '{' || previous === ',')) {
          keyQuoted = true;
          keyToken = '"';
        }
      } else if (char === '{' || char === '[') {
        if (char === '[' && depth === 1 && key === 'notes' && previous === ':') {
          if (found) throw problem('invalid');
          found = inNotes = true;
          afterComma = false;
          key = '';
        }
        depth++;
      } else if (char === '}' || char === ']') depth--;
      if (!/[ \t\r\n]/.test(char)) previous = char;
    }
  }
  check();
  const backup = parse(shell);
  if (
    inNotes ||
    !found ||
    !backup ||
    Array.isArray(backup) ||
    backup.schema !== 1 ||
    !Array.isArray(backup.notes) ||
    backup.notes.length !== 0
  )
    throw problem('invalid');
  return count;
}
