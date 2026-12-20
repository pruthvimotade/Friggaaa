import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Compass,
  BriefcaseBusiness,
  Building2,
  Users,
  PanelsTopLeft,
  Send,
  Inbox,
  CalendarDays,
  ChartNoAxesCombined,
  UserRound,
  Settings,
  PanelLeft,
  Search,
  Plus,
  Bell,
  Moon,
  Sun,
  Layers,
} from "lucide-react";
import { api, Context, Data, Row, setZone } from "./ui";
import { Home, Feed, Detail, Analytics } from "./overview";
import { Discover, Import, SettingsPage } from "./discover";
import { Records, Editor } from "./records";
import { Agenda, Mailbox, TaskEditor } from "./schedule";
import "@fontsource-variable/inter";
import "./style.css";
const links = {
  Overview: LayoutDashboard,
  Discover: Compass,
  Opportunities: BriefcaseBusiness,
  Companies: Building2,
  Contacts: Users,
  Applications: PanelsTopLeft,
  Outreach: Send,
  Inbox,
  Calendar: CalendarDays,
  Analytics: ChartNoAxesCombined,
  Profile: UserRound,
  Settings,
};
const client = new QueryClient();
function App() {
  const nav = useNavigate(),
    loc = useLocation(),
    page = loc.pathname.slice(1) || "Overview";
  const [menu, toggle] = useState(false),
    [dark, theme] = useState(localStorage.theme === "dark"),
    [modal, set] = useState({ kind: "", item: {} as Row }),
    [notice, toast] = useState(""),
    [query, search] = useState("");
  const {
    data: d,
    error,
    refetch,
  } = useQuery<Data>({
    queryKey: ["dashboard"],
    queryFn: () => api("dashboard"),
    refetchInterval: 10000,
    retry: 1,
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>("#search")?.focus();
      }
      if (e.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => toast(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
  }, [loc]);
  if (!d)
    return error ? (
      <main>
        Unable to load workspace. Check MongoDB and Express.{" "}
        <button onClick={() => refetch()}>Retry</button>
      </main>
    ) : (
      <main className="animate-pulse">
        Loading workspace…
        <section style={{ height: 260 }} />
      </main>
    );
  setZone(d.profile.timezone);
  const open = (kind: string, item: Row = {}) => {
    toast("");
    set({ kind, item });
  };
  const go = (s: string) => {
    set({ kind: "", item: {} });
    nav("/" + s);
  };
  async function save(path: string, body: Row, method?: string) {
    try {
      const result = await api(path, body, method);
      await refetch();
      open("");
      toast(
        result.duplicate
          ? "Already saved · original kept"
          : method === "DELETE"
            ? "Deleted"
            : "Saved to workspace",
      );
      return result;
    } catch (e) {
      toast((e as Error).message);
      return null;
    }
  }
  const { kind, item } = modal;
  const reminders = d.tasks.filter(
    (t) =>
      !t.done &&
      Date.parse(t.due) <
        Date.now() + Number(d.profile.remindHours || 24) * 3600000,
  ).length;
  const initials = (d.profile.name || "My Workspace")
    .split(" ")
    .map((s: string) => s[0])
    .slice(0, 2)
    .join("");
  const content =
    page === "Overview" ? (
      <Home />
    ) : page === "Analytics" ? (
      <Analytics />
    ) : page === "Discover" ? (
      <Discover />
    ) : page === "Opportunities" ? (
      <Feed
        key={loc.search}
        initial={new URLSearchParams(loc.search).get("q") || ""}
      />
    ) : page === "Settings" ? (
      <SettingsPage />
    ) : page === "Calendar" ? (
      <Agenda />
    ) : page === "Inbox" ? (
      <Mailbox />
    ) : (
      <Records key={page} page={page} />
    );
  return (
    <Context.Provider value={{ d, open, go, save, toast, notice }}>
      <div className={"shell " + (menu ? "toggle" : "")}>
        {menu && (
          <button
            aria-label="Dismiss navigation"
            className="shade"
            onClick={() => toggle(false)}
          />
        )}
        <aside>
          <strong>
            <i>
              <Layers />
            </i>
            Opportunity<span>OS</span>
          </strong>
          {Object.entries(links).map(([name, Icon], i) => (
            <div key={name} className={i === 10 ? "bottom" : ""}>
              {[0, 5].includes(i) && (
                <small>{i ? "Manage" : "Workspace"}</small>
              )}
              <NavLink to={"/" + (i ? name : "")}>
                <Icon />
                {name}
                {name === "Inbox" && d.messages.length > 0 && (
                  <em>{d.messages.length}</em>
                )}
              </NavLink>
            </div>
          ))}
          <div className="identity">
            <b className="avatar">{initials}</b>
            <div>
              {d.profile.name || "My workspace"}
              <p>Local workspace</p>
            </div>
          </div>
        </aside>
        <div className="workspace">
          <header className="top">
            <button
              aria-label="Toggle navigation"
              onClick={() => toggle(!menu)}
            >
              <PanelLeft />
            </button>
            <h3>{page}</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                go("Opportunities?q=" + encodeURIComponent(query));
                search("");
              }}
            >
              <Search />
              <input
                id="search"
                aria-label="Search opportunities"
                placeholder="Search opportunities…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <kbd>⌘ K</kbd>
            </form>
            <button aria-label="Toggle theme" onClick={() => theme(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <button aria-label="Reminders" onClick={() => go("Calendar")}>
              <Bell />
              {reminders > 0 && <em>{reminders}</em>}
            </button>
            <button
              className="primary"
              aria-label="Add opportunity"
              onClick={() => open("Add opportunity")}
            >
              <Plus />
              <span>Add opportunity</span>
            </button>
            <button className="avatar" onClick={() => go("Profile")}>
              {initials}
            </button>
          </header>
          <main>
            {error && (
              <p className="red">Connection lost. Showing previous data.</p>
            )}
            {content}
          </main>
        </div>
      </div>
      {kind === "Opportunity" ? (
        <Detail j={d.jobs.find((j) => j.key === item.key)!} />
      ) : kind === "Add opportunity" || kind === "Edit opportunity" ? (
        <Import item={item} />
      ) : kind === "Task" ? (
        <TaskEditor item={item} />
      ) : kind ? (
        <Editor kind={kind} item={item} />
      ) : null}
      {!kind && notice && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </Context.Provider>
  );
}
window.addEventListener("unhandledrejection", (e) =>
  console.error(e.reason?.message),
);
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
);
