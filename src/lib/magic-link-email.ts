export type Email = {
  /** Shows in the browser tab, and next to the subject in an inbox. */
  title: string;
  preview: string;
  heading: string;
  body: string;
  /** A receipt under the body: a label on the left, its value on the right. */
  rows?: [string, string][];
  /** The 6-digit code, shown large where the button would be. */
  code?: string;
  button: string;
  url: string;
  footer: string;
};
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function buttonBlock(button: string, href: string, length: number) {
  return `                <!-- Button -->
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                >
                  <tr>
                    <td
                      align="center"
                      bgcolor="#FF971E"
                      style="
                        background-color: #ff971e;
                        border-radius: 10px;
                        mso-padding-alt: 14px 32px;
                      "
                    >
                      <!--[if mso]>
                        <v:roundrect
                          xmlns:v="urn:schemas-microsoft-com:vml"
                          xmlns:w="urn:schemas-microsoft-com:office:word"
                          href="${href}"
                          style="height: 48px; v-text-anchor: middle; width: ${Math.max(160, length * 11 + 60)}px"
                          arcsize="20%"
                          stroke="f"
                          fillcolor="#FF971E"
                        >
                          <w:anchorlock />
                          <center
                            style="
                              color: #ffffff;
                              font-family: Helvetica, Arial, sans-serif;
                              font-size: 16px;
                              font-weight: bold;
                            "
                          >
                            ${button}
                          </center>
                        </v:roundrect>
                      <![endif]-->
                      <!--[if !mso]><!-- -->
                      <a
                        href="${href}"
                        target="_blank"
                        style="
                          display: inline-block;
                          background-color: #ff971e;
                          color: #ffffff;
                          font-family: Helvetica, Arial, sans-serif;
                          font-size: 16px;
                          font-weight: 700;
                          line-height: 1.25;
                          text-align: center;
                          text-decoration: none;
                          padding: 14px 36px;
                          border-radius: 10px;
                          mso-hide: all;
                        "
                      >
                        ${button}
                      </a>
                      <!--<![endif]-->
                    </td>
                  </tr>
                </table>
`;
}

/** The code, then a small link for people who closed the page it goes in. */
function codeBlock(code: string, label: string, href: string) {
  return `                <!-- Code -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td align="center" style="padding-bottom: 20px">
                      <div style="display: inline-block; padding: 16px 20px 16px 28px; background-color: #fff5e8; border-radius: 12px; font-family: Helvetica, Arial, sans-serif; font-size: 36px; line-height: 1.2; font-weight: 700; letter-spacing: 8px; color: #1f1f1f">${code}</div>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="font-family: Helvetica, Arial, sans-serif; font-size: 14px; line-height: 1.5; color: #666666">
                      Closed the page? <a href="${href}" target="_blank" style="color: #006ecf">${label}</a>
                    </td>
                  </tr>
                </table>
`;
}

function rowsBlock(rows: [string, string][]) {
  const cell = "padding: 10px 0; border-bottom: 1px solid #e5e5e5; font-family: Helvetica, Arial, sans-serif; font-size: 16px; line-height: 1.5; vertical-align: top";
  return `                <!-- Rows -->
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom: 32px; border-top: 1px solid #e5e5e5">
${rows.map(([label, value]) => `                  <tr>
                    <td align="left" style="${cell}; padding-right: 16px; color: #666666">${escapeHtml(label)}</td>
                    <td align="right" style="${cell}; color: #1f1f1f">${escapeHtml(value)}</td>
                  </tr>`).join("\n")}
                </table>
`;
}

/** Same design as Bridge's email-templates/magic-link.html. Change both together. */
export function emailHtml(email: Email): string {
  const [title, preview, heading, body, button, href, footer] =
    [email.title, email.preview, email.heading, email.body, email.button, email.url, email.footer].map(escapeHtml);
  const action = email.code ? codeBlock(email.code, button, href) : buttonBlock(button, href, email.button.length);
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
  <head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light only" />
    <meta name="supported-color-schemes" content="light only" />
    <title>${title}</title>
    <!--[if mso]>
      <style type="text/css">
        body,
        table,
        td {
          font-family: Arial, Helvetica, sans-serif !important;
        }
      </style>
    <![endif]-->
  </head>
  <body
    style="
      margin: 0;
      padding: 0;
      background-color: #f5f5f5;
      font-family: Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    "
  >
    <!-- Preheader (hidden preview text) -->
    <div
      style="
        display: none;
        max-height: 0;
        overflow: hidden;
        mso-hide: all;
        font-size: 1px;
        line-height: 1px;
        color: #f5f5f5;
      "
    >
      ${preview}
    </div>

    <table
      role="presentation"
      cellpadding="0"
      cellspacing="0"
      border="0"
      width="100%"
      style="background-color: #f5f5f5; margin: 0; padding: 0"
    >
      <tr>
        <td align="center" style="padding: 40px 16px">
          <!-- Card -->
          <table
            role="presentation"
            cellpadding="0"
            cellspacing="0"
            border="0"
            width="600"
            style="
              width: 100%;
              max-width: 600px;
              background-color: #ffffff;
              border-radius: 16px;
              border: 1px solid #e5e5e5;
            "
          >
            <tr>
              <td
                align="center"
                style="padding: 48px 40px 40px 40px"
              >
                <!-- Logo -->
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  width="100%"
                >
                  <tr>
                    <td align="center" style="padding-bottom: 28px">
                      <img
                        src="https://images.fillout.com/orgid-737092/flowpublicid-uti4bix9xv/widgetid-default/s679vNSfbFqQ99wz8NMNkJ/pasted-image-1783539610152-r5ns4yw4.png"
                        alt="Omelora"
                        width="64"
                        height="64"
                        style="
                          display: block;
                          width: 64px;
                          height: 64px;
                          border: 0;
                          border-radius: 14px;
                        "
                      />
                    </td>
                  </tr>
                </table>

                <!-- Heading -->
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  width="100%"
                >
                  <tr>
                    <td
                      align="center"
                      style="
                        padding-bottom: 12px;
                        font-family: Helvetica, Arial, sans-serif;
                        font-size: 28px;
                        line-height: 1.3;
                        font-weight: 700;
                        color: #1f1f1f;
                      "
                    >
                      ${heading}
                    </td>
                  </tr>
                </table>

                <!-- Body -->
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  width="100%"
                >
                  <tr>
                    <td
                      align="center"
                      style="
                        padding-bottom: 32px;
                        font-family: Helvetica, Arial, sans-serif;
                        font-size: 16px;
                        line-height: 1.5;
                        color: #666666;
                      "
                    >
                      ${body}
                    </td>
                  </tr>
                </table>

${email.rows?.length ? rowsBlock(email.rows) : ""}${action}
                <!-- Divider -->
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  width="100%"
                  style="margin-top: 36px"
                >
                  <tr>
                    <td
                      style="
                        border-top: 1px solid #e5e5e5;
                        font-size: 0;
                        line-height: 0;
                        height: 1px;
                      "
                    >
                      &nbsp;
                    </td>
                  </tr>
                </table>

                <!-- Footer -->
                <table
                  role="presentation"
                  cellpadding="0"
                  cellspacing="0"
                  border="0"
                  width="100%"
                >
                  <tr>
                    <td
                      align="center"
                      style="
                        padding-top: 24px;
                        font-family: Helvetica, Arial, sans-serif;
                        font-size: 12px;
                        line-height: 1.6;
                        color: #999999;
                      "
                    >
                      ${footer}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
          <!-- /Card -->
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/** Plain version, for mail apps that don't show HTML. */
export function emailText(email: Email): string {
  const action = email.code ? `${email.code}\n\nClosed the page? ${email.button}` : email.button;
  const rows = email.rows?.length ? `${email.rows.map(([label, value]) => `${label}: ${value}`).join("\n")}\n\n` : "";
  return `${email.heading}\n\n${email.body}\n\n${rows}${action}:\n${email.url}\n\n${email.footer}`;
}

/** The code people sign in with. `finishing` is for the sign-up form on omelora.org. */
export function codeEmail(code: string, url: string, finishing: boolean): Email {
  return {
    // Starts with the code, so it shows in a phone's notification.
    title: `${code} is your Omelora code`,
    preview: finishing ? "Enter it to finish signing up your club." : "Enter it to sign in to Omelora Fundraise.",
    heading: finishing ? "Finish signing up your club" : "Sign in to Fundraise",
    body: finishing ? "Enter this code on the page where you signed up." : "Enter this code on the sign-in page.",
    code,
    button: "Enter it here",
    url,
    footer: "This code works for one day. If you asked for more than one, use the newest. Didn\u2019t ask for this? You can ignore it. We\u2019ll never ask you to send your code to anyone.",
  };
}
