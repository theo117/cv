import profile from "@/data/professional-profile.json";
import type { ChatTurn } from "./types";

/*
 * Prepared answers for demo mode. Facts come from professional-profile.json, so
 * editing the profile updates the answers. Sentences here only join those facts.
 */

const { experience, projects, education, skills, links } = profile;
type Project = (typeof projects)[number];

const list = (items: readonly string[]) => items.map(item => `- ${item}`).join("\n");
const sentence = (items: readonly string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
const shortName = (project: Project) => project.name.split(" — ")[0];

function job(company: string) {
  const match = experience.find(item => item.company === company);
  if (!match) throw new Error(`Missing experience entry: ${company}`);
  return match;
}
function skillGroup(id: string) {
  const match = skills.find(group => group.id === id);
  if (!match) throw new Error(`Missing skill group: ${id}`);
  return match;
}

function describeJob(company: string) {
  const { role, period, location, type, bullets } = job(company);
  return `${role} at ${company}, ${location} (${period}). ${type}.\n\nFrom his CV:\n${list(bullets)}`;
}

function describeProject(project: Project) {
  return `${project.name}: ${project.label.toLowerCase()}.\n\n${list(project.bullets)}\n\nStack: ${project.stack.join(", ")}.\n\nThe Work section has a short demo, the source code and an engineering case study.`;
}

/** Skill group plus the projects whose published stack uses anything in it. */
function describeSkills(id: string, intro: string) {
  const { items } = skillGroup(id);
  const used = projects.filter(project => project.stack.some(tool => items.includes(tool)));
  const evidence = used.map(project =>
    `${shortName(project)}: ${project.stack.filter(tool => items.includes(tool)).join(", ")}`);
  return `${intro}\n${list(items)}${evidence.length ? `\n\nProjects that use them:\n${list(evidence)}` : ""}`;
}

/** The profile does not rank skills, so report what recurs across projects instead. */
function strongestSkills() {
  const counts = new Map<string, number>();
  for (const tool of projects.flatMap(project => project.stack)) counts.set(tool, (counts.get(tool) ?? 0) + 1);
  const recurring = [...counts].filter(([, count]) => count > 1).map(([tool]) => tool);
  const groups = skills.map(group => `${group.title}: ${group.items.join(", ")}`);
  return `His profile doesn't rank his skills, but ${sentence(recurring)} each appear in more than one of his published projects.\n\nHis full skill set:\n${list(groups)}`;
}

function aboutTheodore() {
  const current = experience.filter(item => item.current).map(item => `${item.role}, ${item.company} (${item.period})`);
  const support = experience.filter(item => item.type === "IT support").map(item => item.company);
  return `${profile.name} is a ${profile.headline} based in ${profile.location}. He holds a ${education[0].name} (${education[0].level}) from ${education[0].institution}.\n\nCurrent work:\n${list(current)}\n\nBefore moving into software he worked in IT support at ${sentence(support)}.`;
}

type Topic = {
  terms: string[];
  answer: () => string;
  /** Broad topics lose to any specific one: "backend experience" is about backend. */
  broad?: boolean;
};

// Within the same breadth, the longest matching term wins.
const topics: Topic[] = [
  { terms: ["about theodore", "about theo", "about him", "who is", "introduce", "background", "summary", "overview"], broad: true, answer: aboutTheodore },
  { terms: ["skill", "skills", "strongest", "technical skills", "tech stack", "technologies", "strengths"], broad: true, answer: strongestSkills },
  { terms: ["pinnacle", "pinnacle ict", "internship", "intern", "crm", "current job", "current role"], answer: () => describeJob("Pinnacle ICT") },
  { terms: ["teodor dev tech", "independent", "freelance", "own business"], answer: () => describeJob("Teodor Dev Tech") },
  { terms: ["experience", "work history", "employment", "career", "jobs", "worked"], broad: true, answer: () =>
    `His experience, most recent first:\n${list(experience.map(item => `${item.role}, ${item.company} (${item.period})`))}\n\nAsk about any of these for more detail.` },
  { terms: ["it support", "technician", "adcock", "adcock ingram", "netsurit", "help desk"], answer: () =>
    `${describeJob("Adcock Ingram")}\n\n${describeJob("Netsurit")}` },
  { terms: ["backend", "back end", "backend development experience", "api", "apis", "server side"], answer: () =>
    describeSkills("backend", "Backend skills listed on his profile:") },
  { terms: ["frontend", "front end", "frontend development experience", "user interface", "ui"], answer: () =>
    describeSkills("frontend", "Frontend skills listed on his profile:") },
  { terms: ["database", "databases", "data modelling"], answer: () =>
    describeSkills("data", "Database skills listed on his profile:") },
  { terms: ["testing", "tests", "debugging", "unit tests"], answer: () =>
    describeSkills("engineering", "Testing and debugging skills listed on his profile:") },
  { terms: ["deployment", "deploy", "devops", "hosting", "ci cd"], answer: () =>
    describeSkills("delivery", "Tools and deployment skills listed on his profile:") },
  { terms: ["project", "projects", "portfolio", "his projects", "built", "applications"], broad: true, answer: () =>
    `He has published ${projects.length} independent projects:\n${list(projects.map(project => `${shortName(project)}: ${project.summary}`))}\n\nAsk about any one of them for more detail.` },
  { terms: ["qualification", "qualifications", "education", "diploma", "degree", "study", "studied", "certificate", "certificates", "certifications", "nqf"], answer: () =>
    `His qualifications:\n${list(education.map(item => `${item.name}, ${item.level}. ${item.institution} (${item.period})`))}\n\nThe certificates can be downloaded from the About section.` },
  { terms: ["contact", "email", "phone", "reach", "get in touch", "linkedin", "github", "hire"], answer: () =>
    `You can contact Theodore directly:\n${list([`Email: ${profile.email}`, `Phone: ${profile.phone}`, `LinkedIn: ${links.linkedin}`, `GitHub: ${links.github}`])}` },
  { terms: ["cv", "resume", "download"], answer: () =>
    "Two versions of his CV can be downloaded from this site: Full-Stack, and Java / Backend. Both are linked in the introduction and in the Contact section." },
  { terms: ["based", "where is he", "where does he live", "location"], answer: () => `He is based in ${profile.location}.` },
];

const projectNames: Record<string, string[]> = {
  tradeflow: ["tradeflow", "trade flow"],
  churchflow: ["churchflow", "church flow", "church"],
  pos: ["javapos", "java pos", "pos", "point of sale"],
  clinical: ["clinical", "clinical reasoning"],
};

// Subjects a recruiter might raise that the published profile does not cover.
const outOfScope = ["salary", "salaries", "earn", "pay", "age", "old", "married", "religion", "religious", "politics", "home address", "id number", "health", "colleagues", "clients"];
const otherTechnologies = ["Python", "C#", ".NET", "PHP", "Ruby", "Rust", "Kotlin", "Swift", "Angular", "Vue", "Django", "Laravel", "MongoDB", "MySQL", "Redis", "Kubernetes", "Terraform", "AWS", "Azure", "GraphQL"];

export const unsupportedAnswer =
  "I can only answer from verified professional information in Theodore's published profile, and that isn't covered there.\n\nYou can ask about his experience, skills, projects or qualifications, or contact him directly.";

// Keeps the symbols that distinguish names such as C# and .NET.
const normalise = (text: string) =>
  ` ${text.toLowerCase().replace(/['’]s\b/g, "").replace(/[^a-z0-9#+.]+/g, " ").replace(/\.(?=\s|$)/g, "").trim()} `;
const mentions = (text: string, term: string) => text.includes(normalise(term));

const findProject = (text: string) =>
  projects.find(project => projectNames[project.id]?.some(name => mentions(text, name)));

/** Technologies listed on the profile that the question names. */
function describeTechnology(text: string) {
  const known = [...new Set([...skills.flatMap(group => group.items), ...projects.flatMap(project => project.stack)])];
  const name = known.filter(item => mentions(text, item)).sort((a, b) => b.length - a.length)[0];
  if (name) {
    const group = skills.find(item => item.items.includes(name));
    const used = projects.filter(project => project.stack.includes(name)).map(shortName);
    return [
      group ? `Yes. ${name} is listed under ${group.title} on his profile.` : `Yes. ${name} is part of his published project work.`,
      used.length ? `It is in the published stack for ${sentence(used)}.` : "",
    ].filter(Boolean).join(" ");
  }
  const missing = otherTechnologies.find(item => mentions(text, item));
  return missing && `${missing} isn't listed on Theodore's published profile, so I can't confirm any experience with it. You can ask him directly.`;
}

export function answerQuestion(message: string, history: readonly ChatTurn[] = []): string {
  const text = normalise(message);
  if (outOfScope.some(term => mentions(text, term))) return unsupportedAnswer;

  const project = findProject(text);
  if (project) return describeProject(project);

  // Follow-ups such as "What stack does it use?" refer to the last project named.
  if (/ (it|that project|this project) /.test(text) && !mentions(text, "it support")) {
    for (const turn of [...history].reverse()) {
      const previous = turn.role === "user" && findProject(normalise(turn.content));
      if (!previous) continue;
      return / (stack|technologies|tech|built with|use|uses) /.test(text)
        ? `${shortName(previous)} uses ${sentence(previous.stack)}.`
        : describeProject(previous);
    }
  }

  const technology = describeTechnology(text);
  if (technology) return technology;

  let best: { topic: Topic; score: number } | undefined;
  for (const topic of topics) {
    const longest = Math.max(0, ...topic.terms.filter(term => mentions(text, term)).map(term => term.length));
    const score = topic.broad ? longest / 100 : longest;
    if (score > (best?.score ?? 0)) best = { topic, score };
  }
  return best ? best.topic.answer() : unsupportedAnswer;
}
