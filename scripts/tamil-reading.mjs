// Formatting for the Tamil Language reader only. Keep the source notes intact for
// search, the tutor, chapter metadata and comparison with the supplied syllabus.
function readerLabels(text) {
  return text
    .replaceAll("past_paper_pattern இல்", "‘Past papers’ பகுதியில்")
    .replaceAll("Linked past-paper questions are listed in related_past_paper_ids.", "தொடர்புடைய வினாக்களை ‘Past papers’ பகுதியில் காணலாம்.")
    .replaceAll("important_vocabulary", "‘முக்கிய சொற்கள்’")
    .replaceAll(" (teaching_sections)", "")
    .replaceAll(" (word_split)", "")
    .replaceAll("text_note இல்", "உரைக் குறிப்பில்")
    .replaceAll("review_notes பார்க்க", "மீளாய்வுக் குறிப்பைப் பார்க்கவும்");
}

// Several comparison tables come as bare pipe-separated rows. Require the
// same column count and a short header so lists containing "|" stay lists.
function tableBlocks(lines) {
  const out = [];
  for (let i = 0; i < lines.length;) {
    const start = i++;
    const header = lines[start];
    if (!header.includes("|")) {
      out.push(header);
      continue;
    }
    while (lines[i]?.includes("|")) i++;
    const rows = lines.slice(start, i);
    const columns = header.split("|").length;
    const bare = rows.length >= 3 && columns >= 3 && !/^[>\s|-]/.test(header)
      && !/^[ |:-]+$/.test(rows[1])
      && header.split("|").every((cell) => cell.trim().length <= 30)
      && rows.every((row) => row.split("|").length === columns);
    if (bare) {
      rows.splice(1, 0, Array(columns).fill("---").join(" | "));
    }
    if (bare || /^\|[ |:-]+\|$/.test(rows[1] ?? "")) {
      // Without a blank line GFM treats the following paragraph as another cell.
      out.push("", ...rows, "");
    } else out.push(...rows);
  }
  return out;
}

// Break up dense prose only at existing sentence boundaries. Preserve quotes,
// numbered examples, poetry, labels and the indentation of lists.
function paragraphs(line) {
  if (line.length < 450 || /^[\s#>|*-]/.test(line) || line.includes("**")) return line;
  const prefix = line.match(/^\d+[.)] +/)?.[0] ?? "";
  const indent = " ".repeat(prefix.length);
  const pieces = line.slice(prefix.length).split(/(?<=(?:[஀-௿]{3}|\))\.) +(?=[஀-௿“‘])| +(?=\(\d{1,2}\) )/u);
  // Long glossaries have one term per semicolon and often no full stops at all.
  if (!prefix && pieces.length === 1 && line.split("; ").length >= 8) {
    return line.replace(/; +/g, ";  \n");
  }
  if (!prefix && pieces.length === 1 && line.split("), ").length >= 8) {
    return line.replace(/\), +/g, "),  \n");
  }
  const groups = [];
  for (const piece of pieces) {
    const previous = groups.at(-1);
    if (!previous || previous.length + piece.length > 360 || /^\(\d+\) /.test(piece)) groups.push(piece);
    else groups[groups.length - 1] += " " + piece;
  }
  // An indented hard break keeps subsequent lines inside the same numbered step.
  return prefix + groups.join(prefix ? "  \n" + indent : "\n\n");
}

export function tamilReading(text) {
  return text.split("\n\n").map((block) => {
    // The JSON in activity fences includes answers and must never be reformatted.
    if (block.startsWith("~~~sb-tamil\n")) return block;
    const lines = readerLabels(block).split("\n");
    // A numbered item inside a mixed bullet list is text, not a nested list.
    const listLine = (line) => line.replace(/^\s*•\s+/, "- ").replace(/^- (\d+)\) /, "- $1\\) ");
    // A numbered learning path can be one multiline source item or several items.
    if (lines.every((line, i) => line.replace(/^(?:- |  )/, "").startsWith((i + 1) + ". "))) {
      return lines.map((line) => paragraphs(line.replace(/^(?:- |  )/, ""))).join("\n");
    }
    return tableBlocks(lines).map((line) => paragraphs(listLine(line))).join("\n").trim();
  }).join("\n\n");
}
