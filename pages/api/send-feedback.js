
import nodemailer from 'nodemailer';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { to, parentName, studentFirstName, subjectName, strandName, lesson, body } = req.body || {};
  if (!to || !studentFirstName || !subjectName || !strandName || !lesson || !body) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;
  if (!user || !pass) return res.status(500).json({ error: 'MAIL_USER/MAIL_PASS not configured' });

  const replyTo = process.env.REPLY_TO || user;

  const num = String(lesson).replace(/[^0-9]/g, '') || String(lesson);
  const subject = `${studentFirstName} – ${subjectName} • ${strandName} • Lesson ${num}`;

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });

    const result = await transporter.sendMail({
      from: user,
      to,
      replyTo,
      subject,
      text: body,
    });

    res.status(200).json({ ok: true, id: result.messageId });
  } catch (e) {
    console.error('Mailer error', e);
    res.status(500).json({ error: 'Failed to send email' });
  }
}
