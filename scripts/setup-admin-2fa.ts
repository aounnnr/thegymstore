// Run on your own computer: npm run admin:2fa
// Prints a new secret. Add it to .env and Netlify as ADMIN_TOTP_SECRET, then add the key to your authenticator app.
import { generateSecret, otpauthUrl } from "../src/lib/admin/totp";

const secret = generateSecret();
console.log("\nAdmin two-step login setup\n");
console.log(
  "1. Add this line to your local .env AND to Netlify environment variables:",
);
console.log(`   ADMIN_TOTP_SECRET=${secret}\n`);
console.log(
  "2. In your authenticator app choose 'Enter a setup key' and type:",
);
console.log(`   Account: The Gym Store admin`);
console.log(`   Key:     ${secret}`);
console.log("   Type: time-based\n");
console.log("   (Or open this link on a phone that has the app: )");
console.log(`   ${otpauthUrl(secret)}\n`);
console.log("3. Redeploy. The admin login will then ask for the 6-digit code.");
console.log("Keep this secret private. Do not paste it in chat or GitHub.\n");
