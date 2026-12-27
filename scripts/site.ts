// Starts the local database and the built site together: pnpm site. Ctrl+C stops both.
// Anything already running is left as it is.
import { spawn } from "node:child_process";
import { connect } from "node:net";
const listening = (port: number) => new Promise<boolean>((done) => { const s = connect(port, "localhost").on("connect", () => { s.destroy(); done(true); }).on("error", () => done(false)); });

if (await listening(5439)) console.log("The database is already running.");
else await import("./db");
if (await listening(3100)) console.log("The site is already running: http://localhost:3100");
else {
  const web = spawn("pnpm", ["start"], { stdio: "inherit" });
  process.on("exit", () => web.kill());
}
