import { SecretManagerServiceClient } from "@google-cloud/secret-manager";
import fs from "fs";
import { Argument, Command } from "@commander-js/extra-typings";
import dotenv from "dotenv";

const scopes = ["root", "front", "back"] as const;
type Scopes = (typeof scopes)[number];

const program = new Command()
  .addArgument(
    new Argument("[scope]").choices([...scopes, "all"]).default("all"),
  )
  .option("--remote");
program.parse();

const { remote: isSupabaseRemote } = program.opts();
const [scope] = program.processedArgs;

const secrets: Record<Scopes, Record<string, string>> = {
  root: {
    GOOGLE_AUTH_CLIENT_ID: "google-oauth-client-id-dev",
    GOOGLE_AUTH_SECRET: "google-oauth-secret-dev",
  },
  back: {
    GOOGLE_MAPS_API_KEY: "google-maps-back-api-key-dev",
    ...(isSupabaseRemote && {
      DATABASE_URL: "supabase-postgres-dev",
      SUPABASE_URL: "supabase-url-dev",
      SUPABASE_KEY: "supabase-key-dev",
    })
  },
  front: {
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: "google-oauth-client-id-dev",
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "google-maps-front-api-key-dev",
    ...(isSupabaseRemote && {
      NEXT_PUBLIC_SUPABASE_URL: "supabase-url-dev",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "supabase-anon-key-dev",
    })
  },
};

const client = new SecretManagerServiceClient();

async function accessSecret(projectId: string, secretName: string) {
  try {
    const [version] = await client.accessSecretVersion({
      name: `projects/${projectId}/secrets/${secretName}/versions/latest`,
    });
    if (!version.payload?.data) throw new Error("Secret is empty");
    return version.payload.data.toString("utf8");
  } catch (err: any) {
    console.error(`⚠️  Failed to fetch secret ${secretName}:\n\t`, err.details);
    return null;
  }
}

async function main() {
  const projectId = await client.getProjectId();

  const scopeList = scope === "all" ? [...scopes] : [scope];

  for (const s of scopeList) {
    const scopePath = s === "root" ? "." : `apps/${s}`;

    // Reading default values from .env.example
    const envExampleContent = fs.readFileSync(`${scopePath}/.env.example`);
    const envExample = dotenv.parse(envExampleContent);
    const envValues = { ...envExample };

    // Fetching secrets from GCP
    console.log(`🔑 Fetching secrets for ${s}...`);
    for (const [key, secretName] of Object.entries(secrets[s])) {
      const value = await accessSecret(projectId, secretName);
      if (value) envValues[key] = value;
    }

    // Writing final .env
    const envContent = Object.entries(envValues)
      .map(([key, value]) => `${key}="${value}"\n`)
      .join("");
    fs.writeFileSync(`${scopePath}/.env`, envContent);

    console.log(`✅ .env generated for ${s}`);
  }
}

main().catch((err) => {
  console.error("❌ Error syncing secrets:", err);
  process.exit(1);
});
