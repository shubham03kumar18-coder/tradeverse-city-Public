'use server'

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface PaymentEmailProps {
  userName: string
  userEmail: string
  ebookTitle: string
  orderId: string
  amount: number
  purchaseDate: string
}

export async function sendPaymentConfirmationEmail({
  userName,
  userEmail,
  ebookTitle,
  orderId,
  amount,
  purchaseDate,
}: PaymentEmailProps) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tradeversecity.com'

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Payment Confirmation — Tradeverse City</title>
</head>
<body style="margin:0;padding:0;background-color:#0a0a0a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#e5e5e5;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0a0a0a;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="580" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;width:100%;background-color:#111111;border-radius:8px;border:1px solid rgba(201,168,76,0.2);overflow:hidden;">

          <!-- Header -->
          <tr>
            <td style="background-color:#0a0a0a;padding:32px 40px;border-bottom:1px solid rgba(201,168,76,0.3);text-align:center;">
              <p style="margin:0;font-size:22px;font-weight:700;color:#C9A84C;letter-spacing:0.5px;">TRADEVERSE CITY</p>
              <p style="margin:4px 0 0;font-size:12px;color:#888;letter-spacing:2px;text-transform:uppercase;">Premium Trading Education</p>
            </td>
          </tr>

          <!-- Checkmark -->
          <tr>
            <td style="padding:40px 40px 0;text-align:center;">
              <div style="display:inline-block;width:64px;height:64px;background-color:rgba(201,168,76,0.1);border:2px solid #C9A84C;border-radius:50%;line-height:60px;font-size:28px;color:#C9A84C;">&#10003;</div>
              <h1 style="margin:20px 0 8px;font-size:24px;font-weight:700;color:#f5f5f5;">Payment Successful!</h1>
              <p style="margin:0;font-size:15px;color:#888;">Hi ${userName}, your order has been confirmed.</p>
            </td>
          </tr>

          <!-- Order Details -->
          <tr>
            <td style="padding:32px 40px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0a0a0a;border-radius:8px;border:1px solid rgba(255,255,255,0.08);overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
                    <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#666;">Ebook</p>
                    <p style="margin:4px 0 0;font-size:16px;font-weight:600;color:#f5f5f5;">${ebookTitle}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="padding:16px 24px;border-right:1px solid rgba(255,255,255,0.06);border-bottom:1px solid rgba(255,255,255,0.06);width:50%;">
                          <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#666;">Amount Paid</p>
                          <p style="margin:4px 0 0;font-size:18px;font-weight:700;color:#C9A84C;">&#8377;${Number(amount).toFixed(2)}</p>
                        </td>
                        <td style="padding:16px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
                          <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#666;">Purchase Date</p>
                          <p style="margin:4px 0 0;font-size:14px;font-weight:500;color:#e5e5e5;">${purchaseDate}</p>
                        </td>
                      </tr>
                      <tr>
                        <td colspan="2" style="padding:16px 24px;">
                          <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#666;">Order ID</p>
                          <p style="margin:4px 0 0;font-size:13px;font-family:monospace;color:#888;">${orderId}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:0 40px 40px;text-align:center;">
              <a href="${siteUrl}/dashboard/my-library" style="display:inline-block;background-color:#C9A84C;color:#0a0a0a;text-decoration:none;padding:14px 32px;border-radius:6px;font-weight:700;font-size:15px;letter-spacing:0.3px;">Read Your Ebook Now</a>
              <p style="margin:20px 0 0;font-size:13px;color:#555;">Need help? Contact us at <a href="mailto:support@tradeversecity.com" style="color:#C9A84C;text-decoration:none;">support@tradeversecity.com</a></p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#0a0a0a;padding:20px 40px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
              <p style="margin:0;font-size:12px;color:#444;">&copy; 2024 Tradeverse City. All rights reserved.</p>
              <p style="margin:6px 0 0;font-size:12px;color:#333;">
                <a href="${siteUrl}" style="color:#555;text-decoration:none;">Website</a>
                &nbsp;&bull;&nbsp;
                <a href="${siteUrl}/dashboard/my-library" style="color:#555;text-decoration:none;">My Library</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`

  try {
    await resend.emails.send({
      from: 'Tradeverse City <noreply@tradeversecity.com>',
      to: userEmail,
      subject: `Payment Confirmed — ${ebookTitle}`,
      html,
    })
  } catch (err) {
    console.error('[v0] Email send failed:', err)
  }
}
