import "server-only";

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

/**
 * Sends transactional email through Resend when configured.
 * Without an API key (local dev), the message is logged instead so flows stay testable.
 */
export async function sendEmail({ to, subject, text, html }: SendEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Vault <onboarding@resend.dev>";

  if (!apiKey) {
    console.info(`[email:dev] to=${to} from=${from} subject=${subject}\n${text}`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  });

  if (!res.ok) {
    // Never leak provider details to the user; log for operators instead.
    console.error("email_send_failed", res.status, await res.text().catch(() => ""));
  }
}

export function emailLayout(title: string, body: string, action?: { label: string; url: string }) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#F7F2E9;font-family:Inter,Arial,sans-serif;color:#17130F">
    <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #E3D9C9;border-radius:8px;padding:28px">
      <div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#6A6157">Vault</div>
      <h1 style="font-size:24px;margin:12px 0 16px">${title}</h1>
      <div style="font-size:15px;line-height:1.6">${body}</div>
      ${action ? `<p style="margin:24px 0"><a href="${action.url}" style="display:inline-block;background:#17130F;color:#fff;text-decoration:none;padding:12px 18px;border-radius:4px">${action.label}</a></p>` : ""}
      <p style="font-size:12px;color:#6A6157;margin-top:24px">If you didn&apos;t request this, you can safely ignore this email.</p>
    </div>
  </body>
</html>`;
}
