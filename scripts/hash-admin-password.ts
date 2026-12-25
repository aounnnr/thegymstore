// Usage: npm run admin:hash
// Prompts for a password (hidden), then prints the two values to put in your .env.
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import { hashPassword } from "../src/lib/admin/password";

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });
    const write = rl as unknown as { _writeToOutput: (s: string) => void };
    write._writeToOutput = (s: string) => {
      if (s.includes(question)) process.stdout.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const pw = await askHidden("Choose an admin password (min 12 characters): ");
  if (pw.length < 12) {
    console.error(
      "Too short. Use at least 12 characters (a long phrase is best).",
    );
    process.exit(1);
  }
  const again = await askHidden("Type it again: ");
  if (again !== pw) {
    console.error("Passwords did not match.");
    process.exit(1);
  }
  console.log(
    "\nAdd these two lines to your .env (and to Netlify's environment settings):\n",
  );
  console.log(`ADMIN_PASSWORD_HASH=${hashPassword(pw)}`);
  console.log(`SESSION_SECRET=${randomBytes(32).toString("base64url")}\n`);
  console.log(
    "Keep your password private. To change it later, run this again and replace both lines.",
  );
}

main();
