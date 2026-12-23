import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { Block, CalloutType } from "@/lib/article";

function renderInline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g);

  return tokens.map((token, i) => {
    // Bold and italic can wrap a link, so their contents are parsed again.
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return <strong key={i}>{renderInline(token.slice(2, -2))}</strong>;
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return <em key={i}>{renderInline(token.slice(1, -1))}</em>;
    }
    const link = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      return /^(https?:|mailto:)/.test(href) ? (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      ) : (
        <Link key={i} href={href}>
          {label}
        </Link>
      );
    }
    return token;
  });
}

// A callout is a hairline box with a plain label; warnings get a warmer label, nothing louder.
const CALLOUT_LABELS: Record<CalloutType, { label: string; careful?: boolean }> = {
  TIP: { label: "Tip" },
  NOTE: { label: "Note" },
  IMPORTANT: { label: "Important" },
  WARNING: { label: "Careful", careful: true },
  CAUTION: { label: "Careful", careful: true },
};

function renderBlock(block: Block, key: number): ReactNode {
  switch (block.kind) {
    case "hr":
      return <hr key={key} />;

    case "heading": {
      const Tag = block.level === 2 ? "h2" : block.level === 3 ? "h3" : "h4";
      return (
        <Tag key={key} id={block.id}>
          {renderInline(block.text)}
        </Tag>
      );
    }

    case "callout": {
      const { label, careful } = CALLOUT_LABELS[block.type];
      return (
        <aside key={key} className={careful ? "note is-careful" : "note"}>
          <strong className="note-label">{label}</strong>
          {block.paragraphs.map((p, i) => (
            <p key={i}>{renderInline(p)}</p>
          ))}
        </aside>
      );
    }

    case "quote":
      return (
        <blockquote key={key}>
          {block.paragraphs.map((p, i) => (
            <p key={i}>{renderInline(p)}</p>
          ))}
        </blockquote>
      );

    case "ul":
      return (
        <ul key={key}>
          {block.items.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );

    case "ol":
      return (
        <ol key={key}>
          {block.items.map((item, i) => (
            <li key={i} value={Number(item.marker) || undefined}>
              {renderInline(item.text)}
            </li>
          ))}
        </ol>
      );

    case "table":
      return (
        <div key={key} className="table-wrap">
          <table>
            {block.header && (
              <thead>
                <tr>
                  {block.header.map((cell, i) => (
                    <th key={i} scope="col">
                      {renderInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case "p":
      return <p key={key}>{renderInline(block.text)}</p>;
  }
}

// Where the in-article call to action goes: before the 3rd section (after two full
// sections), else before the last section, else about 40% of the way down.
function insertPosition(blocks: Block[]) {
  const level = blocks.some((b) => b.kind === "heading" && b.level === 2) ? 2 : 3;
  const sections = blocks.flatMap((b, i) => (b.kind === "heading" && b.level === level ? [i] : []));
  if (sections.length >= 3) return sections[2];
  if (sections.length === 2) return sections[1];
  let pos = Math.max(1, Math.floor(blocks.length * 0.4));
  while (pos < blocks.length && blocks[pos - 1]?.kind === "heading") pos++;
  return pos;
}

export function ArticleBody({ blocks, insert }: { blocks: Block[]; insert?: ReactNode }) {
  const at = insert ? insertPosition(blocks) : -1;
  const rendered = blocks.map(renderBlock);
  if (insert) rendered.splice(Math.min(at, rendered.length), 0, <Fragment key="insert">{insert}</Fragment>);
  return <div className="prose-arc">{rendered}</div>;
}
