import "dotenv/config";
import { z } from "zod";
import mongoose, { Schema } from "mongoose";
export const uri = z
  .string()
  .regex(/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/opportunityos[\w-]*$/)
  .parse(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/opportunityos");
const model = (
  name: string,
  fields: Record<string, any>,
  indexes: any[] = [],
) => {
  const schema = new Schema(
    { key: { type: String, unique: true, required: true }, ...fields },
    { timestamps: true },
  );
  for (const index of indexes) schema.index(index);
  return mongoose.model<any>(name, schema);
};
export const Profile = model("Profile", { data: Object });
export const Company = model("Company", {
  name: String,
  domain: String,
  notes: String,
  watch: Boolean,
  product: String,
  evidence: String,
  careers: String,
  details: Object,
});
export const Job = model(
  "Opportunity",
  {
    companyId: String,
    company: String,
    title: String,
    lastSeen: Date,
    refs: [Object],
    facts: Object,
    change: String,
    mergedInto: String,
    favorite: Boolean,
    override: String,
  },
  [{ "refs.url": 1 }, { companyId: 1, "facts.req": 1 }, { createdAt: -1 }],
);
export const Post = model("Post", { data: Object, status: String });
export const Source = model("Source", {
  type: String,
  priority: Number,
  hours: Number,
  next: Date,
  last: Date,
  error: String,
});
export const Search = model("Search", { data: Object });
export const Run = model(
  "Workflow",
  {
    source: String,
    state: String,
    attempt: Number,
    after: Date,
    lease: Date,
    error: String,
    result: Object,
    duration: Number,
  },
  [{ state: 1, after: 1 }],
);
export const Contact = model("Contact", {
  companyId: String,
  name: String,
  email: String,
  status: String,
  source: String,
  reason: String,
  details: Object,
});
export const Application = model(
  "Application",
  {
    stage: String,
    outreach: String,
    notes: String,
    evidence: String,
    history: [Object],
    positive: Boolean,
    details: Object,
  },
  [{ stage: 1 }],
);
export const Draft = model("Draft", {
  job: String,
  contact: String,
  intent: String,
  resume: String,
  subject: String,
  body: String,
  status: String,
  history: [Object],
});
export const Message = model("Inbox", { job: String, data: Object });
export const Task = model(
  "Task",
  {
    job: String,
    title: String,
    due: Date,
    original: String,
    received: String,
    source: String,
    priority: String,
    checklist: String,
    dependencies: String,
    notes: String,
    done: Boolean,
    review: Boolean,
    history: [Object],
  },
  [{ due: 1, done: 1 }],
);
export const tables = {
  Profile,
  Company,
  Job,
  Post,
  Source,
  Search,
  Run,
  Contact,
  Application,
  Draft,
  Message,
  Task,
};
export async function connect(url = uri) {
  await mongoose.connect(url, { serverSelectionTimeoutMS: 4000 });
  await Promise.all(Object.values(tables).map((m) => m.init()));
}
