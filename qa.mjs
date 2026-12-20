import { spawn, execFileSync } from "node:child_process";
import mongoose from "mongoose";
const name = "opportunityos_test_" + crypto.randomUUID().replaceAll("-", "");
const MONGO_URI = "mongodb://127.0.0.1:27017/" + name;
const env = { ...process.env, MONGO_URI, PORT: "4104" };
execFileSync("npm", ["run", "seed"], { env });
const server = spawn(process.execPath, ["dist/server.js"], {
  env,
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await new Promise((resolve, reject) => {
    server.once("exit", () => reject(Error("QA server failed to start")));
    server.stdout.on("data", (data) => {
      if (data.toString().includes('"event":"ready"')) resolve();
    });
  });
  await import("./browser.mjs");
} finally {
  server.kill();
  await mongoose.connect(MONGO_URI);
  if (mongoose.connection.name === name)
    await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
