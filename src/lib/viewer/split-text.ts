/** Breaks text into sheets of lines. Long lines wrap at a space where they can. */
export function splitText(text: string, columns: number, rows: number): string[][] {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
    .split("\n")
    .flatMap((line) => wrapLine(line, columns));

  const sheets: string[][] = [];
  for (let start = 0; start < lines.length; start += rows) {
    sheets.push(lines.slice(start, start + rows));
  }
  return sheets;
}

function wrapLine(line: string, columns: number): string[] {
  const wrapped: string[] = [];
  let rest = line;
  while (rest.length > columns) {
    const space = rest.lastIndexOf(" ", columns);
    const end = space > 0 ? space : columns;
    wrapped.push(rest.slice(0, end));
    rest = rest.slice(space > 0 ? end + 1 : end);
  }
  return [...wrapped, rest];
}
