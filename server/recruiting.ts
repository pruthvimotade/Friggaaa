import { z } from "zod";
import { fetchJSON, ProcessingRestricted } from "./providers";
import { norm } from "../shared/domain";

export const agency = z.enum(["Hunter", "Apollo"]);
type Provider = z.infer<typeof agency>;
const credential = (p: Provider) => process.env[p.toUpperCase() + "_API_KEY"]?.trim();
export function contactLimit(p: Provider) {
  const n = Number(process.env[p.toUpperCase() + "_DAILY_LIMIT"]);
  return Number.isSafeInteger(n) && n > 0 ? Math.min(n, 100) : 0;
}
export function unavailable(p: Provider) {
  if (!credential(p)) return "Disconnected · missing key";
  if (!contactLimit(p)) return "Disabled · zero request budget";
  return "";
}

export function companyDomain(value: string) {
  const domain = value.trim().toLowerCase().replace(/^www\./, "");
  if (domain.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain) ||
      /(^|\.)(gmail|googlemail|hotmail|outlook|yahoo|icloud|protonmail|live|aol|proton|linkedin|github)\.[a-z.]+$/.test(domain))
    return "";
  return domain;
}

export function workEmail(email: string, domain: string) {
  return !!companyDomain(domain) && z.email().safeParse(email).success &&
    email.split("@")[1].toLowerCase() === companyDomain(domain);
}

const role = /\b(recruit(?:er|ing|ment|ers)?|talent acquisition|human resources|hr|hiring|staffing|careers|jobs)\b/i;
const optional = z.string().trim().max(240).nullish();
const confidence = z.number().min(0).max(100).nullish();
const hunter = z.object({
  data: z.object({
    domain: optional,
    emails: z.array(z.object({
      value: z.string(), position: optional, first_name: optional, last_name: optional,
      department: optional, confidence, city: optional, country: optional,
      sources: z.array(z.object({ uri: z.string() })).nullish(),
    })).max(20).default([]),
  }),
});
const apollo = z.object({
  people: z.array(z.object({
    id: z.string().min(1).max(128), title: optional, first_name: optional,
    city: optional, country: optional,
    organization: z.object({ name: optional, primary_domain: optional }).nullish(),
  })).max(20),
});

export type Prospect = {
  name: string; title: string; email: string; location: string;
  confidence: number | null; reference: string; provider: Provider;
};
export type Lookup = {
  provider: Provider; company: string; domain: string; region: string;
  action: "domain" | "search" | "verify"; email?: string;
};

export async function lookup(input: Lookup, reserve: () => Promise<void>) {
  const { provider, action, region } = input;
  const domain = companyDomain(input.domain);
  if (unavailable(provider)) throw Error("Provider disabled");
  if (action !== "domain" && !domain) throw Error("Company domain required");
  if (provider === "Apollo" && action !== "search") throw Error("Unsupported action");
  const headers = { "X-Api-Key": credential(provider)! };
  const params = new URLSearchParams();
  const prospects: Prospect[] = [];
  if (action === "verify") {
    const email = input.email?.toLowerCase() || "";
    if (!workEmail(email, domain)) throw Error("Work address required");
    params.set("email", email);
    const response = await fetchJSON("https://api.hunter.io/v2/email-verifier?" + params, reserve, headers)
      .catch(error => {
        if (error instanceof ProcessingRestricted) return error;
        throw error;
      });
    if (response instanceof ProcessingRestricted) return { domain, prospects, verification: {
      provider, checkedAt: new Date().toISOString(), confidence: null, outcome: "Restricted",
    } };
    const result = z.object({ data: z.object({
      email: z.email(), status: z.string(), score: confidence,
      disposable: z.boolean().optional(), webmail: z.boolean().optional(),
    }) }).parse(response);
    if (result.data.email.toLowerCase() !== email) throw Error("Address mismatch");
    const status = result.data.status;
    return { domain, prospects, verification: {
      provider, checkedAt: new Date().toISOString(), confidence: result.data.score ?? null,
      outcome: result.data.disposable || result.data.webmail ? "Invalid" :
        status === "valid" ? "Valid" : status === "invalid" || status === "disposable"
        ? "Invalid" : status === "accept_all" ? "Accept-all" : "Unknown",
    } };
  }
  if (provider === "Hunter") {
    params.set(action === "domain" ? "company" : "domain", action === "domain" ? input.company : domain);
    params.set("limit", action === "domain" ? "1" : "20");
    const response = await fetchJSON("https://api.hunter.io/v2/domain-search?" + params, reserve, headers);
    if (action === "domain") {
      const suggestion = z.object({ data: z.object({ domain: optional }) }).parse(response);
      return { domain: companyDomain(suggestion.data.domain || ""), prospects };
    }
    const { data } = hunter.parse(response);
    const found = companyDomain(data.domain || "");
    if (found !== domain) return { domain: "", prospects };
    for (const row of data.emails) {
      const email = row.value.trim().toLowerCase();
      if (!workEmail(email, domain)) continue;
      const title = row.position || row.department || "";
      const inbox = email.split("@")[0];
      if (!role.test(title) && !role.test(inbox)) continue;
      const source = row.sources?.find(s => /^https:\/\//.test(s.uri));
      prospects.push({
        provider, name: [row.first_name, row.last_name].filter(Boolean).join(" ") || title || inbox,
        title: title || inbox, email, confidence: row.confidence ?? null,
        location: [row.city, row.country].filter(Boolean).join(", "),
        reference: source && URL.canParse(source.uri) ? new URL(source.uri).hostname : domain,
      });
    }
  } else {
    params.append("q_organization_domains_list[]", domain);
    for (const title of ["recruiter", "talent acquisition", "human resources"])
      params.append("person_titles[]", title);
    if (region) params.append("person_locations[]", region);
    params.set("per_page", "20");
    const response = await fetchJSON("https://api.apollo.io/api/v1/mixed_people/api_search?" + params,
      reserve, headers, "POST");
    for (const row of apollo.parse(response).people) {
      const org = row.organization;
      if (!org || !row.title || !role.test(row.title)) continue;
      if (org.primary_domain ? companyDomain(org.primary_domain) !== domain :
          !org.name || norm(org.name) !== norm(input.company)) continue;
      prospects.push({
        provider, name: [row.first_name, row.title].filter(Boolean).join(" · "),
        title: row.title, email: "", confidence: null, reference: row.id,
        location: [row.city, row.country].filter(Boolean).join(", "),
      });
    }
  }
  const seen = new Set<string>();
  return { domain, prospects: prospects.filter(p => {
    if (region && p.location && !norm(p.location).includes(norm(region))) return false;
    const key = p.email || p.reference;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 5) };
}
