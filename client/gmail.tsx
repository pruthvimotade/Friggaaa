import { useEffect, useState } from "react";
import { api, fmt, Row, useOS, zone } from "./ui";

function useConnection() {
  const [connection, set] = useState<Row>({});
  useEffect(() => {
    let active = true;
    api("gmail/status").then(s => { if (active) set(s); })
      .catch(() => { if (active) set({ configured: false }); });
    return () => { active = false; };
  }, []);
  return { connection, set };
}

export function GmailInbox({ review }: { review: (data: Row | null) => void }) {
  const { connection, set } = useConnection();
  const [items, list] = useState<Row[]>([]);
  const [busy, wait] = useState(false);
  const [note, report] = useState(location.search.includes("gmail=denied")
    ? "Google authorization did not complete. Retry or use manual entry." : "");
  async function run(fn: () => Promise<void>) {
    wait(true);
    report("");
    try { await fn(); }
    catch (err) { report((err as Error).message); }
    finally { wait(false); }
  }
  function connect(compose: boolean) {
    void run(async () => {
      const { url } = await api("gmail/connect", { compose });
      location.assign(url);
    });
  }
  return <div className="discovery">
    <h2>Gmail</h2>
    {!connection.configured ? <p>Disconnected · Paste a message below or configure Google OAuth.</p> :
      connection.email ? <>
        <p>{connection.email} · {connection.compose ? "Read and draft" : "Read only"} until {fmt(connection.until)}</p>
        <p>Check up to five recruitment matches in the past 30 days. Select a subject to analyze it. Nothing is saved until you confirm.</p>
        <div className="actions">
          <button disabled={busy} onClick={() => run(async () => {
            list([]);
            const rows = await api("gmail/recent", {});
            list(rows);
            if (!rows.length) report("No recent matches.");
          })}>Check recruitment mail</button>
          <button disabled={busy} onClick={() => run(async () => {
            await api("gmail/disconnect", {});
            set({ configured: true });
            list([]);
            review(null);
          })}>Disconnect</button>
        </div>
        {items.map(item => <button className="line full" key={item.id} disabled={busy}
          onClick={() => run(async () => {
            review(null);
            const mail = { ...await api("gmail/preview", { id: item.id }), zone };
            review({ mail, ...await api("analyze", mail) });
          })}>{item.sender} · {item.subject || "No subject"}</button>)}
      </> : <>
        <p>Choose permissions. Google’s compose scope also grants sending rights. This app only creates unsent drafts.</p>
        <div className="actions">
          <button disabled={busy} onClick={() => connect(false)}>Connect read only</button>
          <button disabled={busy} onClick={() => connect(true)}>Connect for reading and drafts</button>
        </div>
      </>}
    {(busy || note) && <p role="status">{busy ? "Checking Gmail…" : note}</p>}
  </div>;
}

export function GmailDraft({ draft }: { draft: Row }) {
  const { connection } = useConnection();
  const { d, save } = useOS();
  const [busy, wait] = useState(false);
  const email = d.contacts.find(c => c.key === draft.contact)?.email;
  if (draft.gmailDraftId) return <p>Exported to Gmail. Review the unsent copy there.</p>;
  if (draft.status !== "Approved" || !email)
    return <p>Choose a work address and save as Approved before creating a Gmail draft.</p>;
  if (!connection.compose) return <p>Connect Gmail with draft permission in Inbox to export.</p>;
  return <details className="discovery">
    <summary>Review saved version for Gmail</summary>
    <p>From {connection.email} · To {email}</p>
    <b>{draft.subject}</b>
    <pre>{draft.body}</pre>
    <p>Only this saved text will be copied. Unsaved edits and attachments are excluded.</p>
    <button disabled={busy} onClick={async () => {
      if (!confirm("Create this unsent Gmail draft for " + email + "?")) return;
      wait(true);
      try {
        await save("gmail/drafts/" + draft.key, {
          confirmed: true, account: connection.email, email, updatedAt: draft.updatedAt,
        });
      } finally { wait(false); }
    }}>Create unsent Gmail draft</button>
  </details>;
}

export function Proposal({ message }: { message: Row }) {
  const { d, save, open } = useOS();
  const a = d.apps.find(row => row.key === message.job);
  const job = d.jobs.find(row => row.key === message.job);
  if (!a || !job) return null;
  const { stage, outreach } = message.data.proposal || {};
  const current = { key: a.key, stage: a.stage };
  return <>
    <p>{job.company} · {job.title}</p>
    {stage && stage !== a.stage &&
      <button onClick={() => save("applications", { ...current, stage })}>Confirm stage · {stage}</button>}
    {outreach && !["Replied", "Bounced", "Suppressed"].includes(a.outreach) &&
      <button onClick={() => save("applications", { ...current, outreach })}>Confirm outreach · {outreach}</button>}
    {!outreach && !["Replied", "Bounced", "Suppressed"].includes(a.outreach) &&
      <button onClick={() => open("Task", { job: a.key, title: "Follow up with " + job.company,
        due: new Date(Date.now() + Math.min(365, Number(d.profile.followDays || 7)) * 86400000).toISOString() })}>
        Schedule follow-up
      </button>}
  </>;
}
