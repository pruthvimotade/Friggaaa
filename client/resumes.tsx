import { useEffect, useState } from "react";
import { api, fmt, label, Row, useOS } from "./ui";

type Project = { url: string; evidence: string };

export function ResumeStudio() {
  const { d } = useOS();
  const [versions, setVersions] = useState<Row[]>([]);
  const [key, select] = useState("");
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [job, choose] = useState("");
  const [ai, available] = useState(false);
  const [useAI, consent] = useState(false);
  const [result, show] = useState<Row | null>(null);
  const [busy, wait] = useState(false);
  const [message, notify] = useState("");

  async function run(action: () => Promise<void>) {
    wait(true);
    notify("");
    show(null);
    try { await action(); }
    catch (e) { notify((e as Error).message); }
    finally { wait(false); }
  }
  async function refresh() {
    const data = await api("resumes");
    setVersions(data.versions);
    available(data.ai);
  }
  useEffect(() => { void run(refresh); }, []);

  function edit() {
    select("");
    show(null);
    consent(false);
  }
  function clear() {
    edit();
    setName("");
    setContent("");
    setProjects([]);
  }
  async function load(id: string) {
    if (!id) return clear();
    const item = await api("resumes/" + id + "/read", {});
    setName(item.name);
    setContent(item.content);
    setProjects(item.projects);
    select(id);
    consent(false);
  }
  async function parse(file: File) {
    if (file.size > 2097152) throw Error("Choose a PDF up to 2 MB.");
    const response = await fetch("/api/resumes/parse", {
      method: "POST", headers: { "Content-Type": "application/pdf" }, body: file,
    });
    if (!response.ok) throw Error("Could not read the PDF. Paste its text below.");
    const data = await response.json();
    clear();
    setContent(data.content);
    setName(file.name.replace(/\.pdf$/i, "").slice(0, 80));
    notify("Check the extracted text and remove sensitive details before saving.");
  }

  return <div className="resume-studio stack">
    <h2>Resume versions</h2>
    <p>Review the text before saving. Edits create a new version. The original PDF stays out of storage.</p>
    <fieldset disabled={busy} className="stack">
      <label>Saved version
        <select value={key} onChange={e => void run(() => load(e.target.value))}>
          <option value="">New version</option>
          {versions.map(v => <option key={v.key} value={v.key}>{v.name} · {fmt(v.createdAt)} · {v.key.slice(0, 6)}</option>)}
        </select>
      </label>
      <label>Import PDF (up to 2 MB)
        <input type="file" accept="application/pdf,.pdf" onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void run(() => parse(file));
        }} />
      </label>
      <label>Version name<input value={name} maxLength={80} onChange={e => { edit(); setName(e.target.value); }} /></label>
      <label>Resume text<textarea rows={8} maxLength={40000} value={content}
        onChange={e => { edit(); setContent(e.target.value); }} /></label>
      {projects.map((project, i) => <div key={i} className="fields">
        {(["url", "evidence"] as const).map(field => <label key={field}>
          {field === "url" ? "GitHub repository URL" : "What you built and skills used"}
          <input value={project[field]} onChange={e => {
            edit();
            setProjects(projects.map((p, n) => n === i ? { ...p, [field]: e.target.value } : p));
          }} />
        </label>)}
        <button onClick={() => { edit(); setProjects(projects.filter((_, n) => n !== i)); }}>Remove project</button>
      </div>)}
      <div className="actions">
        <button disabled={projects.length >= 12} onClick={() => {
          edit(); setProjects([...projects, { url: "", evidence: "" }]);
        }}>Add GitHub evidence</button>
        <button className="primary" disabled={!name.trim() || !content.trim() || !!key}
          onClick={() => void run(async () => {
            const saved = await api("resumes", { name, content, projects, reviewed: true });
            await refresh();
            await load(saved.key);
            notify("Version saved.");
          })}>Confirm and save version</button>
        <button onClick={clear}>New version</button>
        {key && <button onClick={() => {
          if (confirm("Delete this saved resume version?")) void run(async () => {
            await api("resumes/" + key, {}, "DELETE");
            clear();
            await refresh();
          });
        }}>Delete version</button>}
      </div>
      <label>Compare with a vacancy
        <select value={job} onChange={e => { choose(e.target.value); show(null); }}>
          <option value="">Choose a vacancy</option>
          {d.jobs.filter(j => !j.mergedInto && !j.expiredAt && !j.facts.archived)
            .map(j => <option key={j.key} value={j.key}>{label(j)} · {j.facts.location}</option>)}
        </select>
      </label>
      {ai ? <label><input type="checkbox" checked={useAI} onChange={e => {
        consent(e.target.checked); show(null);
      }} /> Use local Ollama for resume and job embeddings and a rule explanation</label>
        : <p>Offline matching enabled. Optional local AI is unconfigured.</p>}
      <button className="primary" disabled={!key || !job} onClick={() => void run(async () =>
        show(await api("resumes/" + key + "/fit", { job, useAI })))}>
        Analyze saved version
      </button>
    </fieldset>
    {(busy || message) && <p aria-live="polite">{busy ? "Working…" : message}</p>}
    {result && <Report r={result} />}
  </div>;
}

function Report({ r }: { r: Row }) {
  const c = r.employer;
  return <article className="stack">
    <h3>{r.eligibility} · Profile score {r.profileScore ?? "unknown"}</h3>
    <p>{r.mode} · {r.similarity === null ? "Unknown" : r.similarity + "%"}</p>
    <p>Shared terms · {r.overlap.join(", ") || "None"}</p>
    <p>Passed · {r.passed.join(", ") || "None"}</p>
    <p>Failed · {r.failed.join(", ") || "None"}</p>
    <p>Needs evidence · {r.unknown.join(", ") || "None"}</p>
    {r.explanation && <p>AI commentary · Check against the rules above. {r.explanation}</p>}
    <h3>Resume evidence</h3>
    <p>Skills mentioned · {r.supported.join(", ") || "None"}</p>
    <p>Missing from resume · {r.gaps.join(", ") || "None identified"}</p>
    {r.projects.map((p: Row, i: number) => <p key={i}>
      <a href={p.url} target="_blank" rel="noreferrer">{p.url}</a> · {p.matches.join(", ") || "No skill overlap"}
    </p>)}
    {r.recommendations.map((v: string) => <p key={v}>{v}</p>)}
    <h3>Prepare for {c.name}</h3>
    <p>{c.domain || "Domain unknown"} · {c.product || "Product unknown"}</p>
    <p>Source · {c.evidence || "Unrecorded"} · Verified date {c.verified || "unknown"}</p>
    <p>{c.roles} recorded roles · {c.applications.length} applications</p>
    {c.applications.map((a: Row) => <p key={a._id}>{a.stage} · {a.outreach || "No outreach"}</p>)}
    {r.questions.map((v: string) => <p key={v}>{v}</p>)}
  </article>;
}
