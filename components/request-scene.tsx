"use client";

import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { Check, Pause, Play } from "lucide-react";
import { link, mist, nearness, opening, type Place, places, worldTransform } from "./request-scene.data";
import { useRequestScene } from "./use-request-scene";
import styles from "./request-scene.module.css";

const captions = [
  { title: "The browser sends a new member.", detail: "JavaScript, JSON and a sign-in token" },
  { title: "Spring Boot checks the request.", detail: "Who is asking, what they may do, what they sent" },
  { title: "PostgreSQL saves the row.", detail: "Through a Spring Data JPA repository" },
];

function Panel({ name, title, note, children }: { name: Place; title: string; note: string; children: ReactNode }) {
  const { x, z } = places[name];
  return (
    <div className={styles.panel} data-part={name} style={{ "--x": x, "--z": z, "--mist": mist(nearness(places[name], opening)) } as CSSProperties}>
      <div className={styles.bar}><span>{title}</span><span>{note}</span></div>
      {children}
    </div>
  );
}

function Link({ name, from, to }: { name: string; from: Place; to: Place }) {
  const { x, z, length, angle } = link(from, to);
  return (
    <div className={styles.link} data-part="link" style={{ "--x": x, "--z": z, "--length": length, "--angle": `${angle}deg` } as CSSProperties}>
      <i data-part={name} />
    </div>
  );
}

/**
 * The opening: one request from ChurchFlow, followed from the browser to the
 * database and back as the page scrolls. The code and the checks are shortened
 * from MemberController, SecurityConfig and MemberService in that repository.
 *
 * The first view is ordinary HTML and CSS, so it shows without JavaScript and
 * stays still for visitors who prefer reduced motion.
 */
export default function RequestScene() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useRequestScene(root, paused);

  return (
    <>
      <div
        className={styles.scene}
        ref={root}
        role="img"
        aria-label="Illustration: a request to add a member travels from the browser, through the ChurchFlow Spring Boot API, to a PostgreSQL database and back."
      >
        <div className={styles.view}>
          <div className={styles.world} data-part="world" style={{ transform: worldTransform(opening) }}>
            <div className={styles.floor} />
            <Link name="to-api" from="browser" to="api" />
            <Link name="to-database" from="api" to="database" />

            <Panel name="database" title="member" note="PostgreSQL">
              <div className={styles.table}>
                <p><b>id</b><b>name</b><b>ministry</b><b>status</b></p>
                <p><span>41</span><span>Sample A</span><span>Music</span><span>Active</span></p>
                <p><span>42</span><span>Sample B</span><span>Youth</span><span>Active</span></p>
                <p className={styles.row} data-part="row"><span>43</span><span>Sample C</span><span>Welcome</span><span>Active</span></p>
              </div>
              <p className={styles.foot}>memberRepository.save(member)</p>
            </Panel>

            <Panel name="api" title="MemberController.java" note="Spring Boot">
              <pre className={styles.code} data-part="handler">
                <b>@PostMapping</b>{"\n"}
                <b>public</b>{" MemberDetailsResponse createMember(\n"}
                {"    "}<b>@RequestBody</b>{" MemberRequest request) {\n"}
                {"  "}<b>return</b>{" memberService.createMember(request);\n}"}
              </pre>
              <ul className={styles.checks}>
                {["Token is valid", "Role may add members", "Email is not in use"].map(text => (
                  <li key={text} data-part="check"><Check aria-hidden="true" />{text}</li>
                ))}
              </ul>
            </Panel>

            <Panel name="browser" title="ChurchFlow" note="Browser">
              <div className={styles.form}>
                <p><span>Name</span><b>Sample C</b></p>
                <p><span>Email</span><b>sample.c@example.com</b></p>
                <p><span>Ministry</span><b>Welcome</b></p>
              </div>
              <div className={styles.send}>
                <span className={styles.submit} data-part="submit">Add member</span>
                <span className={styles.status}>
                  <span data-part="request">POST /api/members</span>
                  <span data-part="response"><Check aria-hidden="true" />200 OK, member added</span>
                </span>
              </div>
            </Panel>
          </div>
        </div>
        <div className={`${styles.captions} shell`}>
          {captions.map(({ title, detail }) => (
            <p key={title} data-part="caption">{title}<span>{detail}</span></p>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="motion-toggle"
        onClick={() => setPaused(value => !value)}
        aria-pressed={paused}
        aria-label={paused ? "Resume scene animation" : "Pause scene animation"}
      >
        {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        <span>{paused ? "Resume motion" : "Pause motion"}</span>
      </button>
    </>
  );
}
