import { app } from "./app";
import { connect } from "./db";
import { z } from "zod";
const port = z.coerce
  .number()
  .int()
  .min(1024)
  .max(65535)
  .parse(process.env.PORT || 4100);
await connect().catch(() => {
  console.error("MongoDB unavailable. Check MONGO_URI and service.");
  process.exit(1);
});
app.listen(port, "127.0.0.1", () =>
  console.info(JSON.stringify({ event: "ready", port })),
);
import { tick } from "./worker";
async function loop() {
  try {
    await tick();
  } catch {
    console.error("Worker unavailable");
  } finally {
    setTimeout(loop, 3000);
  }
}
void loop();
