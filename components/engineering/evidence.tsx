import { sourceUrl, type CaseStudy, type Claim } from "@/data/engineering";

export function SourceLinks({ study, paths }: { study: CaseStudy; paths: string[] }) {
  return <ul className="eng-sources" aria-label="Supporting source files">{paths.map(path => <li key={path}><a href={sourceUrl(study, path)} target="_blank" rel="noreferrer">{path} <span aria-hidden="true">↗</span></a></li>)}</ul>;
}
export function EvidenceList({ items, study }: { items: Claim[]; study: CaseStudy }) {
  return <div className="eng-evidence-list">{items.map(item => <article key={item.title}><h3>{item.title}</h3><p>{item.text}</p><SourceLinks study={study} paths={item.sources} /></article>)}</div>;
}
