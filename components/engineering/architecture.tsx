import type { Architecture as ArchitectureData, CaseStudy } from "@/data/engineering";
import { SourceLinks } from "./evidence";

export function Architecture({ diagram, study, index }: { diagram: ArchitectureData; study: CaseStudy; index: number }) {
  const prefix = `${study.projectId}-diagram-${index}`;
  const width = 960, nodeWidth = 250, nodeHeight = 78;
  const position = (id: string) => {
    const node = diagram.nodes.find(node => node.id === id)!;
    return { x: 35 + node.x * 320, y: 35 + node.y * 185 };
  };
  return (
    <div className="eng-architecture">
      <h3>{diagram.title}</h3>
      <p>{diagram.description}</p>
      <figure className="eng-diagram">
        <svg viewBox={`0 0 ${width} ${diagram.height}`} role="img" aria-labelledby={`${prefix}-title ${prefix}-description`}>
          <title id={`${prefix}-title`}>{diagram.title}</title>
          <desc id={`${prefix}-description`}>{diagram.edges.map(edge => `${diagram.nodes.find(node => node.id === edge.source)!.label} to ${diagram.nodes.find(node => node.id === edge.target)!.label}${edge.label ? ` (${edge.label})` : ""}`).join(". ")}. Component explanations follow the diagram.</desc>
          <defs><marker id={`${prefix}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" /></marker></defs>
          {diagram.edges.map((edge, edgeIndex) => {
            const from = position(edge.source), to = position(edge.target);
            const sameRow = from.y === to.y;
            const forward = from.x < to.x;
            const downward = to.y > from.y;
            const sx = sameRow ? from.x + (forward ? nodeWidth : 0) : from.x + nodeWidth / 2;
            const sy = sameRow ? from.y + nodeHeight / 2 : from.y + (downward ? nodeHeight : 0);
            const ex = sameRow ? to.x + (forward ? 0 : nodeWidth) : to.x + nodeWidth / 2;
            const ey = sameRow ? to.y + nodeHeight / 2 : to.y + (downward ? 0 : nodeHeight);
            const midY = (sy + ey) / 2;
            // Route long entity relationships through column gutters, away from nodes.
            const relational = diagram.title === "Relational document model" && !sameRow;
            const lane = (from.x >= 675 || to.x >= 675 ? 640 : 320) + (edgeIndex % 5 - 2) * 6;
            const fromX = from.x + (lane > from.x + nodeWidth / 2 ? nodeWidth : 0);
            const toX = to.x + (lane > to.x + nodeWidth / 2 ? nodeWidth : 0);
            const path = relational
              ? `M${fromX},${from.y + nodeHeight / 2} H${lane} V${to.y + nodeHeight / 2} H${toX}`
              : sameRow ? `M${sx},${sy} L${ex},${ey}` : `M${sx},${sy} C${sx},${midY} ${ex},${midY} ${ex},${ey}`;
            const labelLines: string[] = [];
            for (const word of edge.label.split(" ")) {
              const last = labelLines.length - 1;
              if (sameRow && last >= 0 && `${labelLines[last]} ${word}`.length <= 9) labelLines[last] += ` ${word}`;
              else if (!sameRow && last >= 0) labelLines[last] += ` ${word}`;
              else labelLines.push(word);
            }
            const labelX = relational ? lane : (sx + ex) / 2;
            const labelY = relational ? to.y - 22 : sameRow ? sy - 12 - (labelLines.length - 1) * 14 : midY - 10;
            return <g key={edgeIndex}><path d={path} pathLength={1} fill="none" stroke="var(--line)" strokeWidth="2" markerEnd={`url(#${prefix}-arrow)`} />{edge.label ? <text x={labelX} y={labelY} textAnchor="middle" className="eng-edge-label">{labelLines.map((line, i) => <tspan key={i} x={labelX} dy={i ? 14 : 0}>{line}</tspan>)}</text> : null}</g>;
          })}
          {diagram.nodes.map(node => {
            const { x, y } = position(node.id);
            return <g key={node.id}><rect x={x} y={y} width={nodeWidth} height={nodeHeight} rx="3" fill="var(--surface)" stroke="var(--line)" /><text x={x + 20} y={y + 44} className="eng-node-label">{node.label}</text></g>;
          })}
        </svg>
        <figcaption className="eng-caption">Arrows show the verified connections. Expand a component below for its responsibility and source.</figcaption>
      </figure>
      <div className="eng-node-explorer">
        {diagram.nodes.map(node => <details key={node.id} className="eng-disclosure"><summary><strong>{node.label}</strong><span className="eng-expand" aria-hidden="true">+</span></summary><div className="eng-disclosure-body"><p>{node.detail}</p><p className="eng-caption">{diagram.edges.filter(edge => edge.source === node.id).map(edge => `→ ${diagram.nodes.find(node => node.id === edge.target)!.label}${edge.label ? ` (${edge.label})` : ""}`).join("; ") || "This component has no outgoing connection in this diagram."}</p><SourceLinks study={study} paths={node.sources} /></div></details>)}
      </div>
      <SourceLinks study={study} paths={diagram.sources} />
    </div>
  );
}
