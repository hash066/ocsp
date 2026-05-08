import AdmZip from "adm-zip";
import Papa from "papaparse";

export type LinkedInConnectionRow = {
  firstName?: string;
  lastName?: string;
  emailAddress?: string;
  company?: string;
  position?: string;
  connectedOn?: string;
  profileUrl?: string;
};

function pick(obj: Record<string, unknown>, keys: string[]): string | undefined {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

export function toDisplayName(row: LinkedInConnectionRow): string {
  const parts = [row.firstName, row.lastName].filter(Boolean);
  return (parts.join(" ").trim() || row.profileUrl || row.emailAddress || "Unknown").toString();
}

export function parseLinkedInConnectionsCsv(csvText: string): LinkedInConnectionRow[] {
  const parsed = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: true,
  });

  const rows = (parsed.data ?? []).map((r: Record<string, unknown>) => {
    const firstName = pick(r, ["First Name", "first_name", "firstName"]);
    const lastName = pick(r, ["Last Name", "last_name", "lastName"]);
    const emailAddress = pick(r, ["Email Address", "email", "emailAddress"]);
    const company = pick(r, ["Company", "company"]);
    const position = pick(r, ["Position", "position", "Title", "title"]);
    const connectedOn = pick(r, ["Connected On", "connectedOn", "connected_on"]);
    const profileUrl = pick(r, ["Profile URL", "profileUrl", "profile_url", "URL", "url"]);
    return { firstName, lastName, emailAddress, company, position, connectedOn, profileUrl };
  });

  return rows.filter((r: LinkedInConnectionRow) => r.firstName || r.lastName || r.profileUrl || r.emailAddress);
}

export function extractConnectionsCsvFromLinkedInZip(zipBuf: Buffer): string {
  const zip = new AdmZip(zipBuf);
  const entries = zip.getEntries();

  // Common path inside LinkedIn export zip: "Connections.csv" or "Connections/Connections.csv"
  const match =
    entries.find((e: { entryName: string }) =>
      /(^|\/)connections\.csv$/i.test(e.entryName.replace(/\\/g, "/")),
    ) ??
    entries.find((e: { entryName: string }) =>
      /connections\.csv$/i.test(e.entryName.replace(/\\/g, "/")),
    );

  if (!match) {
    const names = entries
      .slice(0, 30)
      .map((e: { entryName: string }) => e.entryName)
      .join(", ");
    throw new Error(
      `LinkedIn ZIP does not contain Connections.csv (looked for connections.csv). First entries: ${names}`,
    );
  }

  return match.getData().toString("utf8");
}

