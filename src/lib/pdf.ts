const TYPOGRAPHY: Record<string, string> = {
  "\u2014": "-",
  "\u2013": "-",
  "\u2018": "'",
  "\u2019": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u2026": "...",
  "\u00a0": " ",
};

/** Helvetica/WinAnsi não tem travessões nem aspas curvas. */
function plain(text: string) {
  return text
    .replace(/[\u2014\u2013\u2018\u2019\u201c\u201d\u2026\u00a0]/g, (c) => TYPOGRAPHY[c] ?? c)
    .replace(/[^\x00-\xff]/g, "");
}

function escapePdf(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function wrap(text: string, max: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > max) {
      lines.push(current.trim());
      current = word;
    } else {
      current += " " + word;
    }
  }
  if (current.trim()) lines.push(current.trim());
  return lines;
}

/** Minimal single-page PDF used for demo datasheets. */
export function buildDatasheetPdf(title: string, subtitle: string, sections: { heading: string; body: string }[]) {
  const lines: { text: string; size: number; gap: number; color?: string }[] = [];
  lines.push({ text: "SOLVRA", size: 11, gap: 18, color: "0.043 0.34 0.72" });
  lines.push({ text: title, size: 24, gap: 34, color: "0.043 0.11 0.24" });
  lines.push({ text: subtitle, size: 12, gap: 30, color: "0.35 0.4 0.48" });
  for (const section of sections) {
    lines.push({ text: section.heading, size: 13, gap: 22, color: "0.043 0.11 0.24" });
    for (const line of wrap(section.body, 88)) {
      lines.push({ text: line, size: 10, gap: 16, color: "0.25 0.29 0.36" });
    }
    lines.push({ text: "", size: 10, gap: 10 });
  }
  lines.push({ text: "", size: 10, gap: 8 });
  lines.push({
    text: "SOLVRA - Comercio e Prestacao de Servicos, Lda  |  NIF 5002645998  |  Luanda, Angola",
    size: 8,
    gap: 12,
    color: "0.45 0.49 0.56",
  });

  let y = 790;
  const content = lines
    .map((line) => {
      const chunk = line.text ? `BT /F1 ${line.size} Tf ${line.color ?? "0 0 0"} rg 56 ${y} Td (${escapePdf(line.text)}) Tj ET` : "";
      y -= line.gap;
      return chunk;
    })
    .filter(Boolean)
    .join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}

export type PdfSection = { heading: string; body: string };

/** PDF de várias páginas, para documentos corridos (regulamentos, condições). */
export function buildDocumentPdf(doc: {
  title: string;
  subtitle?: string;
  sections: PdfSection[];
  footer?: string;
}) {
  const pages: string[][] = [];
  let current: string[] = [];
  let y = 790;

  const write = (text: string, size: number, gap: number, color: string) => {
    if (y < 64) {
      pages.push(current);
      current = [];
      y = 790;
    }
    if (text) {
      current.push(`BT /F1 ${size} Tf ${color} rg 56 ${y} Td (${escapePdf(plain(text))}) Tj ET`);
    }
    y -= gap;
  };

  write("SOLVRA", 11, 18, "0.043 0.34 0.72");
  write(doc.title, 22, 32, "0.043 0.11 0.24");
  if (doc.subtitle) write(doc.subtitle, 11, 28, "0.35 0.4 0.48");

  for (const section of doc.sections) {
    write(section.heading, 12.5, 20, "0.043 0.11 0.24");
    for (const line of wrap(section.body, 92)) {
      write(line, 9.5, 14, "0.25 0.29 0.36");
    }
    write("", 9.5, 8, "0.25 0.29 0.36");
  }

  write("", 9, 10, "0.45 0.49 0.56");
  write(
    doc.footer || "SOLVRA - Comercio e Prestacao de Servicos, Lda  |  NIF 5002645998  |  Luanda, Angola",
    8,
    12,
    "0.45 0.49 0.56",
  );
  pages.push(current);

  const total = pages.length;
  const pageIds = pages.map((_, index) => 3 + index * 2);
  const contentIds = pages.map((_, index) => 4 + index * 2);

  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${total} >>`,
  ];

  pages.forEach((lines, index) => {
    const content = lines.join("\n");
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${3 + total * 2} 0 R >> >> /Contents ${contentIds[index]} 0 R >>`,
    );
    objects.push(`<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`);
  });

  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}
