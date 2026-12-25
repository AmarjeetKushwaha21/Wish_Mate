function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapHtml(title, bodyHtml) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#faf9f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
    <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #eceae4;border-radius:16px;padding:28px;">
      <div style="font-size:18px;font-weight:700;color:#7c3aed;margin-bottom:16px;">WishMate</div>
      <h1 style="font-size:20px;margin:0 0 12px;color:#18181b;">${escapeHtml(title)}</h1>
      ${bodyHtml}
      <hr style="border:none;border-top:1px solid #eceae4;margin:24px 0 16px;" />
      <p style="font-size:12px;color:#71717a;margin:0;">You received this email because of your WishMate account notification settings.</p>
    </div>
  </body>
</html>`;
}

export function buildVerificationEmail({ name, verifyUrl }) {
  const safeName = escapeHtml(name || 'there');
  const safeUrl = escapeHtml(verifyUrl);
  return {
    subject: 'Verify your WishMate email address',
    text: `Hi ${name || 'there'},\n\nPlease verify your email address for WishMate by opening this link:\n${verifyUrl}\n\nThis link expires in 24 hours.`,
    html: wrapHtml(
      'Verify your email address',
      `<p style="font-size:14px;line-height:1.6;">Hi ${safeName},</p>
       <p style="font-size:14px;line-height:1.6;">Confirm your email address to enable birthday reminders from WishMate.</p>
       <p style="margin:24px 0;"><a href="${safeUrl}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:10px;font-weight:600;font-size:14px;">Verify Email</a></p>
       <p style="font-size:12px;color:#71717a;">If you didn't create a WishMate account, you can ignore this email.</p>`
    ),
  };
}

export function buildPasswordResetEmail({ name, resetUrl }) {
  const safeName = escapeHtml(name || 'there');
  const safeUrl = escapeHtml(resetUrl);
  return {
    subject: 'Reset your WishMate password',
    text: `Hi ${name || 'there'},\n\nReset your WishMate password using this single-use link:\n${resetUrl}\n\nThis link expires in 1 hour.`,
    html: wrapHtml(
      'Reset your password',
      `<p style="font-size:14px;line-height:1.6;">Hi ${safeName},</p>
       <p style="font-size:14px;line-height:1.6;">We received a request to reset your password. Use the button below within 1 hour:</p>
       <p style="margin:24px 0;"><a href="${safeUrl}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:10px;font-weight:600;font-size:14px;">Reset Password</a></p>
       <p style="font-size:12px;color:#71717a;">If you didn't request this, you can safely ignore this email.</p>`
    ),
  };
}

export function buildTestEmail({ name }) {
  const safeName = escapeHtml(name || 'there');
  return {
    subject: 'WishMate test email notification',
    text: `Hi ${name || 'there'},\n\nYour WishMate Gmail SMTP connection is configured and accepting messages.\nNote: Gmail SMTP confirms acceptance only (not final inbox delivery).`,
    html: wrapHtml(
      'Test email accepted by Gmail',
      `<p style="font-size:14px;line-height:1.6;">Hi ${safeName},</p>
       <p style="font-size:14px;line-height:1.6;">Your WishMate Gmail SMTP configuration worked! Gmail accepted this test message.</p>
       <p style="font-size:13px;color:#52525b;">Note: Gmail SMTP does not provide final inbox delivery receipts, so WishMate records accepted emails as <strong>sent</strong>.</p>`
    ),
  };
}

export function buildReminderEmail({ ownerName, birthdayName, relationship, birthdayDateStr, daysBefore, birthdayUrl, settingsUrl }) {
  const timing = daysBefore === 0 ? 'Today' : daysBefore === 1 ? 'Tomorrow' : `In ${daysBefore} days`;
  const subject =
    daysBefore === 0
      ? `🎂 Today is ${birthdayName}'s Birthday!`
      : `🎂 Reminder: ${birthdayName}'s Birthday is ${timing.toLowerCase()}`;

  const text = [
    `Hi ${ownerName || 'there'},`,
    '',
    `${timing} is ${birthdayName}'s birthday!`,
    relationship ? `Relationship: ${relationship}` : null,
    `Birthday: ${birthdayDateStr}`,
    '',
    `Open birthday details: ${birthdayUrl}`,
    `Manage or disable reminders: ${settingsUrl}`,
  ]
    .filter((l) => l !== null)
    .join('\n');

  const html = wrapHtml(
    daysBefore === 0 ? `Today is ${birthdayName}'s Birthday!` : `${birthdayName}'s Birthday is ${timing}`,
    `<p style="font-size:14px;line-height:1.6;">Hi ${escapeHtml(ownerName || 'there')},</p>
     <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;padding:16px;margin:16px 0;">
       <p style="margin:0 0 6px;font-size:15px;font-weight:600;color:#4c1d95;">🎂 ${escapeHtml(birthdayName)}</p>
       ${relationship ? `<p style="margin:0 0 4px;font-size:13px;color:#5b21b6;">Relationship: ${escapeHtml(relationship)}</p>` : ''}
       <p style="margin:0;font-size:13px;color:#5b21b6;">Birthday: ${escapeHtml(birthdayDateStr)} (${escapeHtml(timing)})</p>
     </div>
     <p style="margin:20px 0;"><a href="${escapeHtml(birthdayUrl)}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;padding:10px 20px;border-radius:10px;font-weight:600;font-size:14px;">Prepare Your Wish</a></p>
     <p style="font-size:12px;color:#71717a;">Want to pause or change email reminders? <a href="${escapeHtml(settingsUrl)}" style="color:#7c3aed;">Manage Email Settings</a></p>`
  );

  return { subject, text, html };
}
