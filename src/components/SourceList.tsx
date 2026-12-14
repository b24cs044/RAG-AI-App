import type { Source } from "@/types";

export default function SourceList({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;

  return (
    <details className="sources">
      <summary>
        Sources ({sources.length})
      </summary>
      <ul>
        {sources.map((source, index) => (
          <li key={`${source.chunkId}-${index}`}>
            <div className="source-head">
              <strong>{source.documentName}</strong>
              <span>
                Page {source.pageNumber} | match {Math.round(source.similarity * 100)}%
              </span>
            </div>
            <p>
              {source.content.length > 420
                ? `${source.content.slice(0, 420)}...`
                : source.content}
            </p>
          </li>
        ))}
      </ul>
    </details>
  );
}
