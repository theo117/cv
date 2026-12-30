"use client";

import { type CSSProperties, type ReactNode, useRef, useState } from "react";
import { AppWindow, Braces, Check, Database, MousePointer2, Pause, Play } from "lucide-react";
import { type Layer, opening } from "./request-scene.data";
import { useRequestScene } from "./use-request-scene";
import styles from "./request-scene.module.css";

const captions = [
  { title: "The browser sends a new member.", detail: "JavaScript, JSON and a sign-in token" },
  { title: "Spring Boot checks the request.", detail: "Who is asking, what they may do, what they sent" },
  { title: "PostgreSQL saves the row.", detail: "Through a Spring Data JPA repository" },
];

const labels = {
  browser: { title: "ChurchFlow", note: "Browser", Icon: AppWindow },
  api: { title: "MemberController.java", note: "Spring Boot", Icon: Braces },
  database: { title: "member", note: "PostgreSQL", Icon: Database },
};

function Panel({ name, children }: { name: Layer; children: ReactNode }) {
  const { title, note, Icon } = labels[name];
  const { transform } = opening.panels.find(panel => panel.name === name)!;
  return (
    <div className={styles.panel} data-part={name} style={{ transform }}>
      <div className={styles.bar}>
        <Icon aria-hidden="true" /><span>{title}</span><span>{note}</span>
      </div>
      {children}
    </div>
  );
}

// Board coordinates are 500 units per panel width. Keep the SVG static and
// translate small lights over it so the whole board needn't repaint every frame.
type Point = readonly [number, number];
const routes: [Point, Point, Point, Point][] = [
  [[500, 440], [390, 440], [310, 360], [0, 360]],
  [[500, 480], [360, 480], [280, 400], [0, 400]],
  [[500, 660], [420, 660], [330, 750], [0, 750]],
  [[670, 780], [670, 910], [570, 1010], [570, 1200]],
  [[800, 780], [800, 870], [910, 980], [910, 1200]],
  [[840, 780], [840, 850], [950, 960], [950, 1200]],
  [[1000, 650], [1150, 650], [1270, 770], [1500, 770]],
  [[1000, 610], [1170, 610], [1290, 730], [1500, 730]],
  [[1000, 470], [1120, 470], [1240, 350], [1500, 350]],
  [[830, 420], [830, 290], [970, 150], [970, 0]],
  [[690, 420], [690, 300], [580, 190], [580, 0]],
  [[650, 420], [650, 320], [540, 210], [540, 0]],
];

const at = ([x, y]: Point) => `translate(calc(var(--unit) * ${x}), calc(var(--unit) * ${y}))`;

function CircuitBoard() {
  return (
    <div className={styles.board} data-part="board">
      <svg viewBox="0 0 1500 1200" fill="none" stroke="currentColor" aria-hidden="true">
        {routes.map(points => <polyline key={String(points)} points={points.join(" ")} />)}
      </svg>
      {routes.map(([start, bend, turn, end], i) => (
        <i className={styles.pulse} key={String(start)} style={{
          "--start": at(start), "--bend": at(bend), "--turn": at(turn), "--end": at(end),
          animationDelay: `${i * -.73}s`,
        } as CSSProperties} />
      ))}
    </div>
  );
}

/** ChurchFlow's request, simplified from MemberController, SecurityConfig and MemberService. */
export default function RequestScene() {
  const root = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useRequestScene(root, paused);

  return (
    <>
      <div
        className={styles.scene}
        ref={root}
        data-paused={paused}
        role="img"
        aria-label="Illustration: a request to add a member travels from the browser, through the ChurchFlow Spring Boot API, to a PostgreSQL database and back."
      >
        <div className={styles.view} data-part="view">
          <div className={styles.world} data-part="world">
            <CircuitBoard />
            <Panel name="database">
              <div className={styles.table}>
                <p><b>id</b><b>name</b><b>ministry</b><b>status</b></p>
                <p><span>41</span><span>Sample A</span><span>Music</span><span>Active</span></p>
                <p><span>42</span><span>Sample B</span><span>Youth</span><span>Active</span></p>
                <p className={styles.row} data-part="row"><span>43</span><span>Sample C</span><span>Welcome</span><span>Active</span></p>
              </div>
              <p className={styles.foot}>memberRepository.save(member)</p>
            </Panel>

            <Panel name="api">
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

            <Panel name="browser">
              <div className={styles.form}>
                <p><span>Name</span><b>Sample C</b></p>
                <p><span>Email</span><b>sample.c@example.com</b></p>
                <p><span>Ministry</span><b>Welcome</b></p>
              </div>
              <div className={styles.send}>
                <span className={styles.submit} data-part="submit">Add member
                  <MousePointer2 className={styles.cursor} data-part="cursor" aria-hidden="true" />
                </span>
                <span className={styles.status}>
                  <span data-part="request">POST /api/members</span>
                  <span data-part="response"><Check aria-hidden="true" />200 OK, member added</span>
                </span>
              </div>
            </Panel>
          </div>
          <div className={styles.labels} data-part="labels">
            {Object.values(labels).map(({ note, Icon }) => (
              <span key={note}><Icon aria-hidden="true" />{note}</span>
            ))}
          </div>
        </div>
        <div className={`${styles.captions} shell`}>
          <div className={styles.route} data-part="route">
            <i data-part="signal" />
            {Object.values(labels).map(({ note, Icon }) => <Icon key={note} data-part="node" />)}
          </div>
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
