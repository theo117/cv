import type { CodeExample, CaseStudy } from "@/data/engineering";
import { sourceUrl } from "@/data/engineering";

// Small server-rendered lexer: no client bundle, HTML injection or network syntax service.
const TOKEN = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:async|await|export|import|from|return|if|else|try|catch|finally|throw|new|const|let|type|function|class|public|private|static|final|void|int|boolean|throws|for|this|extends|implements|package|null|true|false)\b|\b\d+(?:\.\d+)?\b/g;
function highlight(code: string) {
  const output: React.ReactNode[] = [];
  let offset = 0;
  for (const match of code.matchAll(TOKEN)) {
    const index = match.index!;
    if (index > offset) output.push(code.slice(offset, index));
    const value = match[0];
    const kind = /^(\/\/|\/\*|#)/.test(value) ? "comment" : /^["'`]/.test(value) ? "string" : /^\d/.test(value) ? "number" : "keyword";
    output.push(<span key={index} className={`syntax-${kind}`}>{value}</span>);
    offset = index + value.length;
  }
  output.push(code.slice(offset));
  return output;
}

export function SourceCode({ example, study }: { example: CodeExample; study: CaseStudy }) {
  return (
    <details className="eng-disclosure eng-code-example">
      <summary><span><strong>{example.title}</strong><span className="eng-detail-meta">{example.concept}</span></span><span className="eng-expand" aria-hidden="true">+</span></summary>
      <div className="eng-disclosure-body">
        <p>{example.problem}</p>
        <div className="eng-source-bar"><span>{example.language}</span><a href={sourceUrl(study, example.path, example.startLine, example.endLine)} target="_blank" rel="noreferrer">{example.path} <span aria-hidden="true">↗</span></a></div>
        <pre className="eng-code" tabIndex={0} aria-label={`${example.title}, ${example.language} source, lines ${example.startLine} to ${example.endLine}`}><code>{highlight(example.code)}</code></pre>
        <p className="eng-caption">Exact excerpt, lines {example.startLine}-{example.endLine}. Surrounding code omitted. Revision {study.inspectedCommit.slice(0, 7)}.</p>
        <p>{example.explanation}</p>
        <div className="eng-tradeoff"><strong>Limit / trade-off</strong><p>{example.limitation}</p></div>
      </div>
    </details>
  );
}
