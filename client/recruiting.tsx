import { useState } from "react";
import { api, fmt, Row, useOS } from "./ui";
import { blocked } from "../shared/domain";

export function Research({ company, contact }: { company: Row; contact?: Row }) {
  const { d, save } = useOS();
  const [provider, choose] = useState("Hunter");
  const [region, filter] = useState("");
  const [message, report] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [allowed, authorize] = useState(false);
  const [busy, wait] = useState(false);
  const [reason, explain] = useState("");
  const access = d.contactProviders.find(p => p.provider === provider);
  const budget = d.budgets.find(p => p.provider === provider);
  const path = "companies/" + company.key;
  const website = company.details?.website;
  const suggested = website && URL.canParse(website)
    ? new URL(website).hostname.replace(/^www\./, "") : "";
  const paused = !budget?.remaining || Date.parse(budget?.cooldown) > Date.now();
  const ready = allowed && !busy && !access?.reason && !paused;
  function reset() {
    authorize(false);
    setRows([]);
    report("");
    explain("");
  }
  async function request(action: string) {
    if (!ready) return;
    wait(true);
    reset();
    try {
      const data = await api(path + "/research", {
        action, provider, authorized: true, contact: contact?.key, region,
      });
      if (action === "domain") {
        report(data.domain ? "Suggested domain · " + data.domain +
          ". Verify independently and enter it in the company form above." : "No domain found.");
      } else if (action === "verify") {
        report("Hunter result · " + data.verification.outcome + ". Reopen the contact for updated evidence.");
      } else {
        setRows(data.rows);
        if (!data.rows.length) report("No relevant work contacts returned. Use the employer’s application channel.");
      }
    } catch (e) {
      report((e as Error).message);
    } finally {
      wait(false);
    }
  }

  return <div className="stack discovery">
    {contact?.provenance && <p>
      {contact.provenance.provider} · {contact.provenance.reference} · {fmt(contact.provenance.retrievedAt)}
      {" · Confidence "}{contact.provenance.confidence ?? "unknown"}
    </p>}
    {contact?.verification && <p>
      Hunter · {contact.verification.outcome} · {fmt(contact.verification.checkedAt)}
      {" · Score "}{contact.verification.confidence ?? "unknown"} · Delivery is not guaranteed.
    </p>}
    <h3>{contact ? "Check work email" : "Find recruiting contacts"}</h3>
    <p>{company.name} · {company.domain || "No saved domain"}</p>
    {!contact && suggested && suggested !== company.domain &&
      <p>From the saved website · {suggested}. Confirm employer ownership before saving this domain above.</p>}
    {!contact && <>
      <label>Provider
        <select value={provider} disabled={busy} onChange={e => { reset(); choose(e.target.value); }}>
          <option>Hunter</option><option>Apollo</option>
        </select>
      </label>
      <label>Region when disclosed
        <input value={region} maxLength={80} disabled={busy} onChange={e => { reset(); filter(e.target.value); }} />
      </label>
      <p>Use the designated contact first. Apollo search returns roles without email addresses.</p>
    </>}
    <p>{access?.reason || (paused ? "Paused · check Settings" : "Configured")} · {budget?.remaining ?? 0} requests left today</p>
    {contact && (!contact.email || blocked(contact.status)) ?
      <p>Verification requires an active work address.</p> :
      !access?.reason && !paused && <>
        <label><input type="checkbox" checked={allowed} disabled={busy}
          onChange={e => authorize(e.target.checked)} /> I authorize one {provider} request
          using {contact ? "this work email" : "the saved company details and filters"}. Provider credits may apply.</label>
        <div className="actions">
          {contact ? <button disabled={!ready || !company.domain} onClick={() => request("verify")}>Verify address</button> :
            <>
              {provider === "Hunter" && <button disabled={!ready} onClick={() => request("domain")}>Suggest domain</button>}
              <button disabled={!ready || !company.domain} onClick={() => request("search")}>Find recruiters</button>
            </>}
        </div>
      </>}
    {(busy || message) && <p role="status">{busy ? "Checking provider…" : message}</p>}
    {!!rows.length && <>
      <p>Review before saving. Results expire in ten minutes. No email will be sent.</p>
      <label>Why is this contact relevant?
        <input maxLength={240} value={reason} onChange={e => explain(e.target.value)} />
      </label>
      {rows.map(row => {
        const prior = d.contacts.find(c => c.companyId === company.key &&
          (c.email || c.name).toLowerCase() === (row.email || row.name).toLowerCase());
        return <div key={row.token}>
          <b>{row.name}</b>
          <p>{row.title} · {row.location || "Region unknown"} · {row.email || "Email unknown"}</p>
          <p>{row.provider} · {row.reference} · Confidence {row.confidence ?? "unknown"}</p>
          {prior ? <p>Already recorded · {prior.status}</p> :
            <button disabled={!reason.trim() || busy}
              onClick={() => save(path + "/contact", { token: row.token, reason, confirmed: true })}>
              Confirm and save contact
            </button>}
        </div>;
      })}
    </>}
  </div>;
}
