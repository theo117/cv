import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Download } from "lucide-react";
import profile from "@/data/professional-profile.json";
import { caseStudies, type CaseStudy } from "@/data/engineering";
import { Architecture } from "./architecture";
import { EvidenceList, SourceLinks } from "./evidence";
import { SourceCode } from "./source-code";

const sections = [
  ["architecture", "Architecture"], ["workflows", "Workflows"], ["source", "Source walkthroughs"],
  ["decisions", "Decisions & trade-offs"], ["challenges", "Problems addressed"],
  ["reliability", "Testing & reliability"], ["security", "Security"], ["history", "Development history"], ["improvements", "Future improvements"],
];
function CaseSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return <section className="eng-section" id={id} aria-labelledby={`${id}-title`}><h2 id={`${id}-title`}>{title}</h2>{children}</section>;
}
export function CaseStudyPage({ study }: { study: CaseStudy }) {
  const otherStudies = caseStudies.filter(item => item.projectId !== study.projectId);
  const project = profile.projects.find(project => project.href.endsWith(`/${study.repository}`))!;
  return (
    <div className="engineering-site" id="top">
      <a className="skip-link" href="#engineering-main">Skip to engineering content</a>
      <header className="eng-topbar shell"><Link href="/" className="brand"><span className="monogram" aria-hidden="true">tn.</span><span>Theodore Nelson</span></Link><Link href="/#work" className="eng-back"><ArrowLeft size={15} /> All projects</Link><a className="nav-cv" href={profile.links.cvDownload} download>Download CV <Download size={15} /></a></header>
      <main id="engineering-main" tabIndex={-1}>
        <div className="shell eng-intro">
          <nav className="eng-breadcrumb" aria-label="Breadcrumb"><Link href="/#work">Selected work</Link><span aria-hidden="true">/</span><Link href="/engineering/">Engineering</Link></nav>
          <p className="eng-kicker">{study.identity}</p>
          <h1>{study.title}</h1>
          <p className="eng-lead">{study.engineeringSummary}</p>
          <nav className="eng-experience-nav" aria-label={`${study.title} experiences`}><Link href={`/#project-${project.number}`}>Product overview <ArrowUpRight size={16} /></Link><a href="#architecture" aria-current="page">Engineering deep dive</a><a href={`https://github.com/theo117/${study.repository}/tree/${study.inspectedCommit}`} target="_blank" rel="noreferrer">Inspect repository <ArrowUpRight size={16} /></a></nav>
          <p className="eng-verification">Source reviewed at <a href={`https://github.com/theo117/${study.repository}/commit/${study.inspectedCommit}`} target="_blank" rel="noreferrer"><code>{study.inspectedCommit.slice(0, 7)}</code></a><span>Inspected {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${study.inspectedAt}T12:00:00Z`))}</span><span>Application test results are described below.</span></p>
          {study.notice ? <aside className="eng-notice" aria-label="Prototype scope">{study.notice}</aside> : null}
        </div>
        <div className="shell eng-layout">
          <aside className="eng-toc"><nav aria-label="Engineering sections"><p>In this deep dive</p>{sections.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}</nav></aside>
          <div className="eng-reading">
            <CaseSection id="architecture" title="How the parts connect"><p className="eng-section-intro">The implementation path, with source-linked responsibilities. Expand any component to look closer.</p>{study.architecture.map((diagram, index) => <Architecture key={diagram.title} diagram={diagram} study={study} index={index} />)}</CaseSection>
            <CaseSection id="workflows" title="Follow the workflow"><div className="eng-workflows">{study.workflows.map(workflow => <article key={workflow.title}><h3>{workflow.title}</h3><ol className="eng-workflow">{workflow.steps.map(step => <li key={step.title}><h4>{step.title}</h4><p>{step.text}</p></li>)}</ol><SourceLinks study={study} paths={workflow.sources} /></article>)}</div></CaseSection>
            <CaseSection id="source" title="Read the implementation"><p className="eng-section-intro">Short excerpts from the inspected commit. Each explanation separates what the code does from its limitations.</p><div className="eng-source-examples">{study.codeExamples.map(example => <SourceCode key={example.title} example={example} study={study} />)}</div>{study.documentationReferences?.map(reference => <p className="eng-caption" key={reference.url}>Technical context: <a className="text-link" href={reference.url} target="_blank" rel="noreferrer">{reference.title} ↗</a></p>)}</CaseSection>
            <CaseSection id="decisions" title="Decisions & trade-offs"><p className="eng-section-intro">Retrospective technical analysis of the implementation. Alternatives are options to consider today, not a claim they were evaluated during development.</p>{study.technicalDecisions.map(decision => <details className="eng-disclosure" key={decision.title}><summary><strong>{decision.title}</strong><span className="eng-expand" aria-hidden="true">+</span></summary><div className="eng-disclosure-body"><dl className="eng-definition-list">{([['Requirement', decision.requirement], ['Implemented approach', decision.approach], ['Why it fits', decision.fit], ['Advantages', decision.advantages], ['Trade-offs', decision.tradeoffs], ['Possible alternatives', decision.alternatives]]).map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl><SourceLinks study={study} paths={decision.sources} /></div></details>)}</CaseSection>
            <CaseSection id="challenges" title="Engineering problems addressed"><p className="eng-section-intro">These are problems addressed by the code, explained through source review. They are not reconstructed personal debugging stories.</p>{study.engineeringChallenges.map(challenge => <article className="eng-challenge" key={challenge.title}><h3>{challenge.title}</h3><dl className="eng-definition-list">{([['Problem', challenge.problem], ['Investigation: source review', challenge.investigation], ['Implemented solution', challenge.solution], ['Verification boundary', challenge.verification], ['Technical takeaway', challenge.lesson]]).map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl><SourceLinks study={study} paths={challenge.sources} /></article>)}</CaseSection>
            <CaseSection id="reliability" title="Testing & reliability"><EvidenceList items={study.testing} study={study} /></CaseSection>
            <CaseSection id="security" title="Security boundaries"><EvidenceList items={study.security} study={study} /></CaseSection>
            <CaseSection id="history" title="Development history"><p className="eng-section-intro">Selected, verified Git commit records. Commit messages describe recorded changes; they do not establish individual authorship or a personal learning experience.</p><ol className="eng-history">{study.developmentHistory.map(item => <li key={item.commit}><time dateTime={item.date}>{item.date}</time><a href={`https://github.com/theo117/${study.repository}/commit/${item.commit}`} target="_blank" rel="noreferrer">{item.title} <span aria-hidden="true">↗</span></a><code>{item.commit.slice(0, 7)}</code></li>)}</ol></CaseSection>
            <CaseSection id="improvements" title="What could improve next"><p className="eng-section-intro">Proposed future work, based on the inspected implementation.</p><EvidenceList items={study.futureImprovements} study={study} /></CaseSection>
            <section className="eng-section eng-next" aria-labelledby="more-engineering"><h2 id="more-engineering">Explore another project</h2>{otherStudies.map(item => <Link href={`/engineering/${item.projectId}/`} key={item.projectId}><span>{item.title}<small>{item.identity}</small></span><ArrowUpRight size={20} /></Link>)}</section>
          </div>
        </div>
      </main>
      <footer className="shell eng-footer"><Link href="/#work" className="text-link"><ArrowLeft size={15} /> Back to selected work</Link><a href={profile.links.email}>Request a walkthrough <ArrowUpRight size={15} /></a></footer>
    </div>
  );
}
