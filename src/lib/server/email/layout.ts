import { readFileSync } from 'node:fs'
import type { Locale } from '../../i18n'

type Letter = {
  locale: Locale
  subject: string
  heading?: string
  intro?: string
  code?: string
  facts?: [string, string][]
  message?: string
  action?: { label: string; url: string }
  note?: string
  contact?: { label: string; url: string }
  signature?: string
}
const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const wrap = (text: string) => escape(text).replace(/\r?\n/g, '<br>')
function href(link: string) {
  const url = new URL(link)
  if (!['https:', 'http:'].includes(url.protocol)) throw Error('Invalid email destination')
  return escape(url.href)
}
// Embed the existing heart mark. No remote images, tracking or web fonts.
let icon: Buffer | undefined
function logo() {
  if (!icon)
    for (const root of ['build/client', 'static']) {
      try {
        icon = readFileSync(root + '/icons/app-192.png')
        break
      } catch {
        /* Text branding remains available. */
      }
    }
  return icon
}
const cid = 'heart@katzenherz.ch'
const font = "Nunito,'Trebuchet MS',Arial,sans-serif"
const table = 'role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0"'
const paragraph = (text: string) =>
  '<p style="margin:0 0 18px;font:17px/1.58 ' + font + ';color:#293f34">' + wrap(text) + '</p>'
export function letter({
  locale,
  subject,
  heading = subject,
  intro,
  code,
  facts = [],
  message,
  action,
  note,
  contact,
  signature = 'KatzenHerz',
}: Letter) {
  const mark = logo()
  const text = [
    heading,
    intro,
    code,
    facts.map(([key, value]) => key + ' · ' + value).join('\n'),
    message,
    action && action.label + '\n' + action.url,
    note,
    contact && contact.label + '\n' + contact.url,
    signature,
  ]
    .filter(Boolean)
    .join('\n\n')
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(subject)}</title>
 <style>@media only screen and (max-width:520px){.sheet{padding:24px 18px!important}.title{font-size:27px!important}.frame{padding:16px 8px!important}}</style></head>
 <body style="margin:0;padding:0;color:#293f34;background:#f5e9d8;font-family:${font}">
 <table ${table} bgcolor="#f5e9d8"><tr><td class="frame" align="center" style="padding:34px 14px">
 <!--[if mso]><table role="presentation" width="560"><tr><td><![endif]-->
 <table ${table} bgcolor="#fffbf5" style="max-width:560px;table-layout:fixed;border-radius:26px;border:1px solid #e8dfd3">
 <tr><td class="sheet" style="padding:34px 38px 28px;text-align:left;overflow-wrap:anywhere;word-break:break-word">
 <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${mark ? `<td style="padding-right:10px"><img alt="" src="cid:${cid}" width="46" height="46" style="display:block;border:0"></td>` : ''}
 <td style="font:700 25px/1.25 Georgia,serif;color:#a3344c">KatzenHerz</td></tr></table>
 <h1 class="title" style="margin:24px 0 16px;font:normal 33px/1.15 Georgia,serif;color:#293f34;hyphens:manual;text-wrap:balance">${escape(heading)}</h1>
 ${intro ? paragraph(intro) : ''}
 ${code ? `<table ${table} style="margin:6px 0 22px"><tr><td align="center" bgcolor="#fbeeea" style="border-radius:16px;padding:20px 4px;color:#87223c;font:bold 34px/1.2 monospace;letter-spacing:5px">${escape(code)}</td></tr></table>` : ''}
 ${facts.length ? `<table ${table} style="margin:2px 0 20px;table-layout:fixed"><tr><td bgcolor="#edf1e8" style="border-radius:16px;padding:12px 20px">${facts.map(([key, value]) => `<p style="margin:9px 0;font:14px/1.5 ${font};color:#546157">${escape(key)}<br><strong style="font-size:17px;color:#293f34">${wrap(value)}</strong></p>`).join('')}</td></tr></table>` : ''}
 ${message ? paragraph(message) : ''}
 ${action ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px"><tr><td align="center" bgcolor="#a3344c" style="border-radius:28px;mso-padding-alt:14px 22px"><a href="${href(action.url)}" style="display:inline-block;padding:14px 22px;font:bold 16px/1.35 ${font};text-decoration:none;color:#ffffff">${escape(action.label)} &nbsp;→</a></td></tr></table>` : ''}
 ${note ? `<p style="margin:0 0 20px;font:15px/1.55 ${font};color:#546157">${wrap(note)}</p>` : ''}
 <p style="border-top:1px solid #e8dfd3;padding-top:18px;margin:6px 0 0;font:italic 17px/1.6 Georgia,serif;color:#a3344c">♥ &nbsp;${escape(signature)}${contact ? `<br><a href="${href(contact.url)}" style="font:14px/1.7 ${font};color:#546157;text-decoration:underline">${escape(contact.label)}</a>` : ''}</p>
 </td></tr></table><!--[if mso]></td></tr></table><![endif]-->
 </td></tr></table></body></html>`
  return {
    subject,
    text,
    html,
    attachments: mark
      ? [
          {
            filename: 'katzenherz.png',
            content: mark,
            cid,
            contentType: 'image/png',
            contentDisposition: 'inline' as const,
          },
        ]
      : [],
  }
}
