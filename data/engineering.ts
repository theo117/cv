import tradeflow from "./engineering/tradeflow.json";
import churchflow from "./engineering/churchflow.json";
import javaPos from "./engineering/java-pos.json";
import clinical from "./engineering/clinical-reasoning-assistant.json";

export type EvidenceStatus = "verified-implementation" | "retrospective-explanation" | "author-confirmed-experience" | "proposed-improvement" | "unverified";
export type Evidence = { status: EvidenceStatus; sources: string[] };
export type Claim = Evidence & { title: string; text: string };
export type ArchitectureNode = Evidence & { id: string; label: string; detail: string; x: number; y: number };
export type Architecture = Evidence & { title: string; description: string; height: number; nodes: ArchitectureNode[]; edges: { source: string; target: string; label: string }[] };
export type Workflow = Evidence & { title: string; steps: { title: string; text: string }[] };
export type CodeExample = Evidence & { title: string; path: string; startLine: number; endLine: number; code: string; language: string; problem: string; explanation: string; concept: string; limitation: string; omittedContext: boolean };
export type TechnicalDecision = Evidence & { title: string; requirement: string; approach: string; fit: string; advantages: string; tradeoffs: string; alternatives: string };
export type EngineeringChallenge = Evidence & { title: string; problem: string; investigation: string; solution: string; verification: string; lesson: string };
export type CaseStudy = Evidence & {
  projectId: string; repository: string; title: string; identity: string; engineeringSummary: string;
  inspectedCommit: string; inspectedAt: string; verificationStatus: "source-reviewed"; notice?: string;
  sourceReferences: { id: string; path: string; revision?: string }[]; architecture: Architecture[]; workflows: Workflow[];
  codeExamples: CodeExample[]; technicalDecisions: TechnicalDecision[]; engineeringChallenges: EngineeringChallenge[];
  testing: Claim[]; security: Claim[]; developmentHistory: (Evidence & { date: string; commit: string; title: string })[];
  lessonsLearned: Claim[]; futureImprovements: Claim[];
  documentationReferences?: (Evidence & { title: string; url: string })[];
};

const studies: CaseStudy[] = [tradeflow, churchflow, javaPos, clinical] as CaseStudy[];

// Fail the build instead of accidentally publishing a draft or an untraceable claim.
function validateEvidence(study: CaseStudy) {
  const paths = new Set(study.sourceReferences.map(source => source.path));
  function visit(value: unknown): void {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if ("status" in record) {
      if (!["verified-implementation", "retrospective-explanation", "proposed-improvement"].includes(String(record.status))) {
        throw new Error(`Unapproved evidence in ${study.projectId}`);
      }
      if (!Array.isArray(record.sources) || record.sources.some(path => !paths.has(String(path)))) {
        throw new Error(`Invalid source reference in ${study.projectId}`);
      }
      if (record.sources.length === 0 && !("commit" in record)) {
        throw new Error(`Missing source evidence in ${study.projectId}`);
      }
    }
    Object.values(record).forEach(visit);
  }
  visit(study);
  if (!/^[a-f0-9]{40}$/.test(study.inspectedCommit)) throw new Error("Source revision must be pinned");
  return study;
}
export const caseStudies = studies.map(validateEvidence);
export function getCaseStudy(projectId: string) { return caseStudies.find(study => study.projectId === projectId); }
export function sourceUrl(study: CaseStudy, path: string, start?: number, end?: number) {
  const file = path.split("/").map(encodeURIComponent).join("/");
  const revision = study.sourceReferences.find(source => source.path === path)?.revision ?? study.inspectedCommit;
  return `https://github.com/theo117/${study.repository}/blob/${revision}/${file}${start ? `#L${start}${end ? `-L${end}` : ""}` : ""}`;
}
