import { google } from "googleapis";

const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";

export function getGmailOAuth2Client() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error(
      "Missing GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, or GOOGLE_OAUTH_REDIRECT_URI",
    );
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function buildGmailConsentUrl(state: string): string {
  const oauth2 = getGmailOAuth2Client();
  return oauth2.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [GMAIL_SEND_SCOPE, "openid", "email"],
    state,
  });
}

export async function exchangeCodeForTokens(code: string) {
  const oauth2 = getGmailOAuth2Client();
  const { tokens } = await oauth2.getToken(code);
  return tokens;
}

export async function sendGmailMessage(opts: {
  refreshToken: string;
  to: string;
  subject: string;
  bodyText: string;
}): Promise<string | undefined | null> {
  const oauth2 = getGmailOAuth2Client();
  oauth2.setCredentials({ refresh_token: opts.refreshToken });
  const gmail = google.gmail({ version: "v1", auth: oauth2 });

  const lines = [
    `To: ${opts.to}`,
    `Subject: ${opts.subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    opts.bodyText.replace(/\r?\n/g, "\r\n"),
  ];
  const raw = Buffer.from(lines.join("\r\n"))
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const sent = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw },
  });
  return sent.data.id;
}

export { GMAIL_SEND_SCOPE };
