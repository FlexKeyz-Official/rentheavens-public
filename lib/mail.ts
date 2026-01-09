import nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_SECURE = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : SMTP_PORT === 465;
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || ""; // MUST be provided via env in production
const SMTP_FROM = process.env.SMTP_FROM || `RentHeavens <no-reply@rentheavens.com>`;

const transportOptions: any = {
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
};
if (SMTP_USER && SMTP_PASS) transportOptions.auth = { user: SMTP_USER, pass: SMTP_PASS };

const transporter = nodemailer.createTransport(transportOptions);

export async function sendMail({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}) {
  const info = await transporter.sendMail({
    from: SMTP_FROM,
    to,
    subject,
    text,
    html,
  });
  return info;
}
