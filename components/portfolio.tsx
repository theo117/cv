import profile from "@/data/professional-profile.json";
import { projectEngineeringPaths } from "@/data/project-engineering-links";
import ProjectVideo from "./project-video";
import ProjectOrbit from "./project-orbit";
import RequestScene from "./request-scene";
import PortfolioMotion from "./portfolio-motion";
import { AskTheoButton, AskTheoPrompts } from "./ai-assistant/AskTheo";
import { isAssistantEnabled } from "@/lib/ai/config";
import {
  ArrowUpRight,
  Download,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  Phone,
  Plus,
} from "lucide-react";

const { links, projects, experience: journey, skills: capabilities, education } = profile;

const assistantEnabled = isAssistantEnabled(process.env.NEXT_PUBLIC_AI_ASSISTANT_ENABLED, process.env.NODE_ENV);

type Project = (typeof projects)[number];

function ProjectFacts({ project }: { project: Project }) {
  return (
    <dl className="project-facts">
      <div>
        <dt>The problem</dt>
        <dd>{project.problem}</dd>
      </div>
      <div>
        <dt>The implementation</dt>
        <dd>{project.impact}</dd>
      </div>
      <div>
        <dt>Engineering note</dt>
        <dd>{project.lesson}</dd>
      </div>
    </dl>
  );
}

/** The viewer shows every fact; the page keeps them one click away. */
function ProjectDetails({ project, viewer = false }: { project: Project; viewer?: boolean }) {
  return (
    <article
      className="project"
      data-reveal={viewer ? undefined : ""}
      id={`${viewer ? "viewer" : "project"}-${project.number}`}
    >
      <div className="project-visual">
        <ProjectVideo src={project.video} name={project.name} />
      </div>
      <div className="project-copy">
        <p className="project-label">{project.label}</p>
        <h3>{project.name}</h3>
        <p className="project-summary">{project.summary}</p>
        {viewer && <ProjectFacts project={project} />}
        <ul className="tags" aria-label={`${project.name} technologies`}>
          {project.stack.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="project-links">
          <a className="project-engineering-link" href={projectEngineeringPaths[project.id]}>
            Explore the engineering <ArrowUpRight size={16} />
          </a>
          {"liveHref" in project && (
            <a href={project.liveHref} target="_blank" rel="noreferrer">
              {project.id === "tradeflow" ? "Live web app" : "Live demo"} <ArrowUpRight size={16} />
            </a>
          )}
          {project.id === "tradeflow" && (
            <a href="/videos/tradeflow-voice-walkthrough.mp4">
              Watch voice quote walkthrough <ArrowUpRight size={16} />
            </a>
          )}
          {"installerHref" in project && (
            <a href={project.installerHref}>
              Windows installer <ArrowUpRight size={16} />
            </a>
          )}
          <a href={project.href} target="_blank" rel="noreferrer">
            GitHub <ArrowUpRight size={16} />
          </a>
        </div>
        {!viewer && (
          <details className="project-more">
            <summary>How I built it <Plus size={18} aria-hidden="true" /></summary>
            <ProjectFacts project={project} />
          </details>
        )}
      </div>
    </article>
  );
}

export default function Portfolio() {
  return (
    <div className="site" id="top">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="topbar shell">
        <a className="brand" href="#top">
          <span className="monogram" aria-hidden="true">
            tn.
          </span>
          <span>Theodore Nelson</span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#work">Work</a>
          <a href="#experience">Experience</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="nav-cv" href={links.cvDownload} download>
          Download CV <Download size={15} />
        </a>
        <details className="mobile-nav">
          <summary aria-label="Navigation menu">
            <Menu size={21} />
          </summary>
          <nav aria-label="Mobile navigation">
            <a href="#work">Work</a>
            <a href="#experience">Experience</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
          </nav>
        </details>
      </header>

      <PortfolioMotion />
      <main id="main" tabIndex={-1}>
        <section className="intro section" aria-labelledby="hero-title">
          <div className="shell intro-content">
            <p className="eyebrow">{profile.location}</p>
            <h1 id="hero-title">Theodore Nelson</h1>
            <p className="intro-role">Junior Software Developer</p>
            <p className="intro-copy">
              I improve enterprise CRM screens at Pinnacle ICT. I built TradeFlow SA, a quotation
              and invoicing app, and locally tested voice-to-quote using self-hosted speech recognition.
            </p>
            <div className="intro-actions">
              <a className="button button-light" href={links.cvDownload} download>Download Full-Stack CV <Download size={17} aria-hidden="true" /></a>
              <a className="button intro-secondary" href={projectEngineeringPaths.tradeflow}>TradeFlow case study <ArrowUpRight size={17} aria-hidden="true" /></a>
            </div>
            <a className="text-link" href={links.backendDownload} download>Java / Backend CV <Download size={16} aria-hidden="true" /></a>
          </div>
        </section>

        <section className="manifesto shell section" aria-label="Introduction">
          <p className="eyebrow">My background</p>
          <h2 data-reveal>From IT support<br />to software <em>development.</em></h2>
          <div className="manifesto-detail" data-reveal>
            <p>{profile.summary}</p>
            <div className="cv-options"><a className="text-link" href={links.cvDownload} download>Full-Stack CV <Download size={16} /></a><a className="text-link" href={links.backendDownload} download>Java / Backend CV <Download size={16} /></a></div>
          </div>
        </section>

        <section className="work-section shell section" id="work">
          <div className="section-heading" data-reveal>
            <div>
              <p className="eyebrow">Selected work</p>
              <h2>Projects I’ve built.</h2>
            </div>
            <p>
              Four independent projects.
              <br />
              Source code, demos and technical details.
            </p>
          </div>
          <ProjectOrbit projects={projects.map(({ number, name, image }) => ({ number, name, image }))}>
            {projects.map((project) => (
              <div key={project.number} data-project-panel={project.number} hidden>
                <ProjectDetails project={project} viewer />
              </div>
            ))}
          </ProjectOrbit>
          <div className="projects" id="project-list">
            {projects.map((project) => (
              <ProjectDetails key={project.number} project={project} />
            ))}
          </div>
        </section>

        <details className="shell churchflow-demo">
          <summary className="text-link">See how ChurchFlow saves a member <Plus size={18} aria-hidden="true" /></summary>
          <div className="hero-sequence">
        <section className="hero" aria-label="ChurchFlow request animation">
          <RequestScene />
        </section>
        </div>
        </details>

        <section className="experience-section" id="experience">
          <div className="shell section experience-layout">
            <div className="experience-intro" data-reveal>
              <p className="eyebrow">Experience</p>
              <h2>
                A foundation in support.
                <br />
                <em>A focus on software.</em>
              </h2>
              <p>
                My professional experience is in IT support and a software
                development internship. Alongside this, I build independent web
                and desktop applications through Teodor Dev Tech.
              </p>
              <a className="text-link" href={links.cvDownload} download>
                View my full CV <Download size={16} />
              </a>
            </div>
            <div className="timeline">
              {journey.map((item) => (
                <article
                  className="experience-item" data-reveal
                  data-current={item.current || undefined}
                  key={item.company}
                >
                  <div className="experience-meta">
                    <span>{item.period} · {item.location}</span>
                    <span>{item.type}</span>
                  </div>
                  <h3>{item.role}</h3>
                  <p className="company">
                    {item.company}
                    {item.current && <span className="current">Current</span>}
                  </p>
                  <ul className="experience-bullets">{item.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}</ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="about-section shell section" id="about">
          <div className="about-layout" data-reveal>
            <div>
              <p className="eyebrow">About & skills</p>
              <h2>
                Building projects.
                <br />
                <em>Learning from feedback.</em>
              </h2>
            </div>
            <div className="about-copy">
              <p data-reveal>
                I&apos;m a junior software developer based in Pretoria with a
                Diploma in Systems Development and a background in IT support.
              </p>
              <p data-reveal>
                What I enjoy most about software development is taking an idea
                and turning it into something useful. I enjoy exploring new
                technologies, solving technical problems and finding ways to make
                everyday tasks easier through software.
              </p>
              <p data-reveal>
                Alongside my internship at Pinnacle ICT, I develop my own
                applications through Teodor Dev Tech. These projects give me
                opportunities to apply what I&apos;ve learnt, experiment with
                different technologies and improve my understanding of software
                development.
              </p>
              <p data-reveal>
                I value learning from experienced developers and welcome
                constructive feedback. My goal is to become a well-rounded
                software developer who not only builds working applications but
                also understands how they work and how to maintain and improve
                them.
              </p>
            </div>
          </div>
          <div className="skills">
            {capabilities.map((group) => (
              <div className="skill" data-reveal key={group.title}>
                <h3>{group.title}</h3>
                <p>{group.detail}</p>
                <ul className="tags">{group.items.map(item => <li key={item}>{item}</li>)}</ul>
              </div>
            ))}
          </div>
          <div className="qualifications" data-reveal>
            <div>
              <p className="eyebrow">Education & qualifications</p>
              <p>
                Systems Development.
                <br />
                IT support qualifications.
              </p>
            </div>
            <div className="credential-list">
              {education.map(credential => (
                <a data-reveal key={credential.certificate} href={credential.certificate} download>
                  <span className="credential-year">{credential.period}</span>
                  <span>
                    <strong>{credential.name}</strong>
                    <small>{credential.level} · {credential.institution}</small>
                  </span>
                  <Download size={17} aria-label="Download certificate" />
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div className="shell contact-layout" data-reveal>
            <div>
              <p className="eyebrow">Get in touch</p>
              <h2>
                Looking for my
                <br />
                <em>next development role.</em>
              </h2>
              <p>
                I’m looking for a junior backend or full-stack role where I can
                contribute, learn and build useful software with a team.
              </p>
              <a className="button contact-button" href={links.email}>
                Let’s talk <ArrowUpRight size={18} />
              </a>
            </div>
            <div className="contact-details" data-reveal>
              <span className="availability">
                <i aria-hidden="true" /> Open to opportunities
              </span>
              <a href={links.email}>
                <Mail size={17} />
                <span>theodorelnelson@outlook.com</span>
                <ArrowUpRight size={16} />
              </a>
              <a href={links.phone}>
                <Phone size={17} />
                <span>+27 60 636 0886</span>
                <ArrowUpRight size={16} />
              </a>
              <p>
                <MapPin size={17} /> Pretoria, South Africa
              </p>
              <p id="references">References available on request.</p>
              <div className="contact-socials">
                <a href={links.github} target="_blank" rel="noreferrer">
                  <Github size={17} /> GitHub
                </a>
                <a href={links.linkedin} target="_blank" rel="noreferrer">
                  <Linkedin size={17} /> LinkedIn
                </a>
                <a href={links.cvDownload} download>
                  <Download size={17} /> Full-Stack CV
                </a>
                <a href={links.backendDownload} download>
                  <Download size={17} /> Java / Backend CV
                </a>
              </div>
            </div>
          </div>
          {assistantEnabled && (
            <div className="shell contact-assistant">
              <AskTheoButton />
              <AskTheoPrompts />
            </div>
          )}
        </section>
      </main>
      <footer className="shell">
        <a className="footer-name" href="#top">
          Theodore Nelson<span>Software developer in Pretoria.</span>
        </a>
        <p>Teodor Dev Tech</p>
        <a className="text-link" href="#top">
          Back to top <ArrowUpRight size={15} />
        </a>
      </footer>
    </div>
  );
}
