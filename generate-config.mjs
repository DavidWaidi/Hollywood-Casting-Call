
import { writeFile } from "node:fs/promises";

const supabaseUrl = process.env.SUPABASE_URL;
const supabasePublishableKey =
  process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  console.error(
    "Missing required environment variables: SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY"
  );
  process.exit(1);
}

let parsedUrl;

try {
  parsedUrl = new URL(supabaseUrl);
} catch {
  console.error("SUPABASE_URL must be a valid URL.");
  process.exit(1);
}

if (parsedUrl.protocol !== "https:") {
  console.error("SUPABASE_URL must use HTTPS.");
  process.exit(1);
}

// Only browser-safe configuration belongs here.
// Never expose a Supabase secret or service_role key.

const publicConfig = {
  supabaseUrl,
  supabasePublishableKey
};

const output =
  `window.HGC_CONFIG = Object.freeze(${JSON.stringify(publicConfig)});\n`;

await writeFile(
  new URL("../public-config.js", import.meta.url),
  output,
  "utf8"
);

console.log("Generated public-config.js");
