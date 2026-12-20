import { useForm } from "react-hook-form";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";
import { DateTime } from "luxon";
import { X } from "lucide-react";
export type Row = Record<string, any>;
export type Data = {
  profile: Row;
  jobs: Row[];
  companies: Row[];
  apps: Row[];
  contacts: Row[];
  messages: Row[];
  tasks: Row[];
  drafts: Row[];
  runs: Row[];
  sources: Row[];
  searches: Row[];
  budgets: Row[];
  contactProviders: Row[];
  suggestions: Row[];
  searchBlock: string;
  follow: string[];
};
export async function api(
  path: string,
  body?: Row,
  method = body ? "POST" : "GET",
) {
  const res = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: "Service unavailable" }));
  if (!res.ok || (data.error && !data.key))
    throw Error(data.error || "Request failed");
  return data;
}
export const Context = createContext<{
  d: Data;
  notice: string;
  open: (kind: string, item?: Row) => void;
  save: (path: string, body: Row, method?: string) => Promise<any>;
  toast: (s: string) => void;
  go: (s: string) => void;
}>(null!);
export const useOS = () => useContext(Context);
export let zone = "Asia/Kolkata";
export function setZone(s: string) {
  zone = s || "Asia/Kolkata";
}
export const local = (s?: string) =>
  (s ? DateTime.fromISO(s) : DateTime.now()).setZone(zone);
export const fmt = (s?: string) =>
  s ? local(s).toFormat("dd LLL yyyy · h:mm a") : "Unknown";
export const inputDate = (s?: string) =>
  local(s).toFormat("yyyy-MM-dd'T'HH:mm");
export const utc = (s: string, z = zone) =>
  DateTime.fromISO(s, { zone: z }).toUTC().toISO();
export const label = (j?: Row) =>
  j ? j.company + " · " + j.title : "Unlinked";
export const options = (rows: Row[], name: (r: Row) => string = label) =>
  Object.fromEntries(rows.map((r) => [r.key, name(r)]));
export const words = (k: string) =>
  (
    ({
      cgpa: "CGPA",
      url: "Source URL",
      apply: "Application URL",
      min: "Minimum years",
      max: "Maximum years",
      cutoff: "Minimum CGPA",
      year: "Graduation year",
      years: "Years of experience",
      salary: "Annual INR minimum",
      stipend: "Monthly INR minimum",
      req: "Requisition ID",
      batches: "Eligible batches",
      type: "Employment type",
      modes: "Work modes",
      types: "Job types",
      job: "Opportunity",
      companyId: "Company",
      key: "Board identifier",
      hours: "Interval in hours (0 for manual)",
      enabled: "Enable index requests",
      body: "Message",
      zone: "Timezone",
      roles: "Preferred roles",
      locations: "Locations",
      followDays: "Follow-up after (days)",
      remindHours: "Remind within (hours)",
      contact: "Recipient",
      published: "Published date",
      restriction: "Relocation required",
      joining: "Required availability",
    }) as Record<string, string>
  )[k] ||
  k[0].toUpperCase() +
    k.slice(1).replace(/[A-Z]/g, (m) => " " + m.toLowerCase());
export function Form({
  fields,
  initial = {},
  choices = {},
  submit,
  action = "Save",
  required = "",
  children,
}: {
  fields: string;
  initial?: Row;
  choices?: Row;
  submit: (r: Row) => unknown;
  action?: string;
  required?: string;
  children?: ReactNode;
}) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Row>({ defaultValues: initial });
  const [error, set] = useState("");
  return (
    <form
      className="fields"
      onSubmit={handleSubmit(async (v) => {
        set("");
        try {
          await submit(v);
        } catch (e) {
          set((e as Error).message);
        }
      })}
    >
      {fields
        .split(" ")
        .filter(Boolean)
        .map((k) => {
          const props = {
              ...register(k),
              required: required.split(" ").includes(k),
            },
            opts = choices[k],
            big =
              "body notes skills projects achievements description experience checklist instructions evidenceText"
                .split(" ")
                .includes(k);
          return (
            <label key={k} className={big ? "wide" : ""}>
              {words(k)}
              {props.required ? " *" : ""}
              {opts ? (
                <select {...props}>
                  <option value="">Select…</option>
                  {Object.entries(
                    Array.isArray(opts)
                      ? Object.fromEntries(opts.map((o) => [o, o]))
                      : opts,
                  ).map(([v, t]) => (
                    <option key={v} value={v}>
                      {String(t)}
                    </option>
                  ))}
                </select>
              ) : big ? (
                <textarea {...props} rows={k === "body" ? 8 : 3} />
              ) : (
                <input
                  {...props}
                  type={
                    ["watch", "done", "positive", "archived", "enabled"].includes(k)
                      ? "checkbox"
                      : ["received", "due"].includes(k)
                        ? "datetime-local"
                        : ["published", "applied", "last", "verified"].includes(
                              k,
                            )
                          ? "date"
                          : k === "email"
                            ? "email"
                            : "text"
                  }
                />
              )}
            </label>
          );
        })}
      {children}
      {error && (
        <p role="alert" className="wide red">
          {error}
        </p>
      )}
      <div className="wide">
        <button disabled={isSubmitting} className="primary">
          {isSubmitting ? "Saving…" : action}
        </button>
      </div>
    </form>
  );
}
export function Dialog({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { open, notice } = useOS(),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={() => open("")}>
      <header>
        <h2>{title}</h2>
        <button aria-label="Close" onClick={() => open("")}>
          <X />
        </button>
      </header>
      <div className="stack">
        {notice && <p role="alert">{notice}</p>}
        {children}
      </div>
    </dialog>
  );
}
export function Empty({ children }: { children?: ReactNode }) {
  return <p className="empty">{children || "Nothing here yet."}</p>;
}
export function Badge({ job: j }: { job: Row }) {
  return (
    <span
      className={
        "badge " +
        (j.eligibility === "Ineligible" ? "bad" : j.score >= 80 ? "good" : "")
      }
    >
      {j.score == null ? "Unknown" : j.score + "% fit"}
    </span>
  );
}
export function Logo({ name }: { name: string }) {
  return (
    <b
      className="logo"
      style={{
        background: ["#5b58ce", "#147a78", "#c05b32", "#283963", "#9561af"][
          name.charCodeAt(0) % 5
        ],
      }}
    >
      {name
        .split(" ")
        .slice(0, 2)
        .map((s) => s[0])}
    </b>
  );
}
export function Remove({ path }: { path: string }) {
  const { save } = useOS();
  return (
    <button
      className="red"
      onClick={() =>
        confirm("Delete this record permanently?") &&
        void save(path, {}, "DELETE")
      }
    >
      Delete
    </button>
  );
}
