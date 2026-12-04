/* A small CSV reader (RFC 4180), enough for a published Google Sheet.
   It understands:
   - commas inside quotes:    "Smith, Jr",2026-12-02
   - quotes inside quotes:    "The ""Pro""",2026-12-02  →  The "Pro"
   - line breaks inside quotes, and \n or \r\n line endings.
   It reads one character at a time and remembers whether it is inside quotes. */

export function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (inQuotes) {
            if (char === '"' && text[i + 1] === '"') {
                field += '"';       // "" is an escaped quote
                i++;
            } else if (char === '"') {
                inQuotes = false;   // closing quote
            } else {
                field += char;
            }
        } else if (char === '"') {
            inQuotes = true;
        } else if (char === ',') {
            row.push(field);
            field = '';
        } else if (char === '\n' || char === '\r') {
            if (char === '\r' && text[i + 1] === '\n') i++; // \r\n is one line break
            row.push(field);
            rows.push(row);
            row = [];
            field = '';
        } else {
            field += char;
        }
    }

    // Last line (files often end without a line break)
    if (field !== '' || row.length) {
        row.push(field);
        rows.push(row);
    }
    return rows;
}
