import mongoose from "mongoose";
import {
  connect,
  Profile,
  Contact,
  Application,
  Source,
  Task,
  Message,
  Draft,
  Run,
} from "./db";
import { ingest, generate } from "./jobs";
import { hash } from "./parse";
import { job, profile } from "../shared/domain";
await connect();
if (
  process.env.NODE_ENV === "production" ||
  !/^opportunityos(?:_demo|_test\w*)?$/.test(mongoose.connection.name)
)
  throw Error("Use local opportunityos demo database");
const p = profile.parse({
  name: "Pruthviraj Motade",
  email: "candidate@example.com",
  degree: "B.Tech Computer Engineering",
  college: "Vishwakarma Institute of Technology, Pune",
  year: "2027",
  cgpa: "8.38",
  scale: "10",
  years: "0",
  skills:
    "Java, Python, SQL, JavaScript, TypeScript, React, Node.js, Express.js, MongoDB, PostgreSQL, Prisma, REST APIs, Git, Data Structures and Algorithms",
  experience: "Computer vision internship at C-DAC Pune",
  projects:
    "CureConnect, SkillifyAI, Last-Mile Delivery Tracker, AcadMe, OpportunityOS",
  locations: "Pune, Bengaluru, Mumbai, Hyderabad, Remote",
  roles: "Software Engineer, Backend, Full Stack, Graduate Engineer, Frontend",
  modes: "Hybrid, Remote",
  stipend: "20000",
  salary: "600000",
});
await Profile.updateOne(
  { key: "local" },
  { $setOnInsert: { data: p } },
  { upsert: true },
);
const date = (days: number) => new Date(Date.now() + days * 86400000);
const names = [
  "Orbit Labs",
  "Mintwave",
  "Polar Systems",
  "Cobalt Cloud",
  "Terra Stack",
  "Fjord Data",
  "Lumen Works",
  "Arc Finance",
  "Pixel Grove",
  "Vector Health",
  "Tide Logic",
  "Nova Grid",
];
const roles = [
  "Software Engineer Intern",
  "Backend Developer",
  "Full Stack Intern",
  "Frontend Engineer",
  "Graduate Engineer Trainee",
  "Data Analyst",
  "Platform Engineer",
];
for (let i = 0; i < 24; i++) {
  const company = names[i % 12],
    title = roles[i % 7],
    facts = job.parse({
      company,
      title,
      req: "demo-" + i,
      location: ["Pune", "Bengaluru", "Mumbai", "Hyderabad"][i % 4],
      type: /Intern/.test(title) ? "Internship" : "Full-time",
      mode: i % 3 ? "Hybrid" : "Remote",
      source: "Demo",
      published:
        i === 10
          ? ""
          : date(-i % 12)
              .toISOString()
              .slice(0, 10),
      pay: i % 5 === 4 ? "" : /Intern/.test(title) ? "₹30k/month" : "8–12 LPA",
      skills: [
        "React, Node.js, TypeScript",
        "Java, SQL, Spring Boot",
        "React, MongoDB, JS",
        "React, TypeScript, CSS",
        "Java, Git",
        "Python, SQL, Tableau",
      ][i % 6],
      degree: "B.Tech",
      min: "0",
      batches: "2026, 2027",
      cutoff: i % 6 === 5 ? "8.5" : i % 4 ? "7.5" : "",
      email: "team" + (i % 12) + "@example.com",
      description:
        "Fictional opening for demonstration. Work with a product team to design, test and ship software.",
    });
  const { key } = await ingest(facts);
  if (i < 9) {
    const stage = [
      "Applied",
      "Screening",
      "Interview",
      "Assessment",
      "Applied",
      "Rejected",
      "Shortlisted",
      "Assessment",
      "Offer",
    ][i];
    await Application.updateOne(
      { key },
      {
        $setOnInsert: {
          stage,
          history: [
            { at: date(-i - 2), stage: i === 6 ? stage : "Applied" },
            { at: date(-1), stage },
          ],
          outreach: i === 2 ? "Replied" : "None",
        },
      },
      { upsert: true },
    );
    const c = await Contact.findOne({ email: facts.email });
    if (i < 2 && c)
      await Draft.updateOne(
        { key: hash(key, c.key, "Direct application") },
        {
          $setOnInsert: {
            job: key,
            contact: c.key,
            intent: "Direct application",
            status: "Drafted",
            ...generate(p, { company, title, facts }, c, "Direct application"),
          },
        },
        { upsert: true },
      );
    if (i < 6) {
      const k = hash("demo task", i),
        due = date([0.25, 1.2, 2, 3, -1, -2][i]);
      await Task.updateOne(
        { key: k },
        {
          $setOnInsert: {
            job: key,
            title: [
              "Submit coding challenge",
              "Follow up with Mintwave",
              "Technical interview",
              "Complete assessment",
              "Review portfolio",
              "Send resume",
            ][i],
            due,
            priority: i % 2 ? "Normal" : "High",
            source: "Demo",
            done: i === 5,
          },
        },
        { upsert: true },
      );
      if (i === 3)
        await Message.updateOne(
          { key: k },
          {
            $setOnInsert: {
              job: key,
              data: {
                subject: "Demo assessment",
                category: "Assessment",
                confirmed: due,
                evidence: "Complete within 72 hours.",
              },
            },
          },
          { upsert: true },
        );
    }
  }
}
for (const key of ["fixture", "failure"])
  await Source.updateOne(
    { key },
    { $setOnInsert: { hours: 0, type: "Simulation" } },
    { upsert: true },
  );
await Run.updateOne(
  { key: hash("demo failure") },
  {
    $setOnInsert: {
      state: "Failed",
      source: "failure",
      error: "Simulated unavailable",
      attempt: 1,
    },
  },
  { upsert: true },
);
await mongoose.disconnect();
