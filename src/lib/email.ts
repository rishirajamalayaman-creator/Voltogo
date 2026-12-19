import nodemailer from "nodemailer";

export interface EmailSendResult {
  delivered: boolean;
  mode: "smtp" | "dev-log";
  previewLink?: string;
}

export async function sendAppEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  previewLink?: string;
}): Promise<EmailSendResult> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || "587");
  const from = process.env.SMTP_FROM || "VOLTGO <no-reply@voltgo.local>";

  if (!host || !user || !pass) {
    console.info(
      `[VOLTGO Email Dev Log] To: ${params.to} | Subject: ${params.subject}${
        params.previewLink ? ` | Link: ${params.previewLink}` : ""
      }`
    );
    return {
      delivered: false,
      mode: "dev-log",
      previewLink: params.previewLink,
    };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });

  return { delivered: true, mode: "smtp" };
}
