import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { caseStudies } from "@/data/engineering";
export const metadata: Metadata = {
  title: "Engineering deep dives | Theodore Nelson", description: "Source-linked architecture, workflows and technical trade-offs across four software projects.",
  alternates: { canonical: "/engineering/" },
  openGraph: { title: "Engineering deep dives | Theodore Nelson", description: "Source-linked architecture and implementation walkthroughs.", url: "/engineering/" },
  twitter: { title: "Engineering deep dives | Theodore Nelson", description: "Source-linked architecture and implementation walkthroughs." },
};
export default function EngineeringIndex() {
  return <div className="engineering-site shell eng-index"><a className="skip-link" href="#main">Skip to content</a><Link href="/#work" className="eng-back"><ArrowLeft size={16} /> Back to selected work</Link><main id="main" tabIndex={-1}><h1>Inside the implementation.</h1><p className="eng-lead">Architecture, source code and technical trade-offs. Four projects, each with its own engineering focus.</p><div className="eng-index-list">{caseStudies.map(study => <article key={study.projectId}><p className="eng-kicker">{study.identity}</p><h2><Link href={`/engineering/${study.projectId}/`}>{study.title} <ArrowUpRight size={25} /></Link></h2><p>{study.engineeringSummary}</p><Link className="text-link" href={`/engineering/${study.projectId}/`}>Explore the engineering <ArrowUpRight size={16} /></Link></article>)}</div></main></div>;
}
