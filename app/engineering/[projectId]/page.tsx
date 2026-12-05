import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { caseStudies, getCaseStudy } from "@/data/engineering";
import { CaseStudyPage } from "@/components/engineering/case-study";

export const dynamicParams = false;
export function generateStaticParams() { return caseStudies.map(study => ({ projectId: study.projectId })); }
export async function generateMetadata({ params }: { params: Promise<{ projectId: string }> }): Promise<Metadata> {
  const { projectId } = await params;
  const study = getCaseStudy(projectId);
  if (!study) notFound();
  const title = `${study.title}: Engineering | Theodore Nelson`;
  return {
    title, description: study.engineeringSummary,
    alternates: { canonical: `/engineering/${study.projectId}/` },
    openGraph: { title, description: study.engineeringSummary, url: `/engineering/${study.projectId}/` },
    twitter: { title, description: study.engineeringSummary },
  };
}
export default async function EngineeringPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const study = getCaseStudy(projectId);
  if (!study) notFound();
  return <CaseStudyPage study={study} />;
}
