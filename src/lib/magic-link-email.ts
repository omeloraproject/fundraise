export type Email = {
  /** Shows in the browser tab, and next to the subject in an inbox. */
  title: string;
  preview: string;
  heading: string;
  body: string;
  button: string;
  url: string;
  footer: string;
};
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Same design as Bridge's email-templates/magic-link.html. Change both together. */
export function emailHtml(email: Email): string {
  const [title, preview, heading, body, button, href, footer] =
    [email.title, email.preview, email.heading, email.body, email.button, email.url, email.footer].map(escapeHtml);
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

                <!-- Button -->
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
                          style="height: 48px; v-text-anchor: middle; width: ${Math.max(160, email.button.length * 11 + 60)}px"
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
  return `${email.heading}\n\n${email.body}\n\n${email.button}:\n${email.url}\n\n${email.footer}`;
}

export const MAGIC_LINK_SUBJECT = "Sign in to Omelora Fundraise";

export function magicLinkEmail(url: string): Email {
  return {
    title: MAGIC_LINK_SUBJECT,
    preview: "Click the link below to sign in to Omelora Fundraise.",
    heading: "Sign in to Fundraise",
    body: "Click the link below to sign in",
    button: "Sign in",
    url,
    footer: "If you didn\u2019t request this email, there\u2019s nothing to worry about, you can safely ignore it. This link is valid for 24 hours. Do not forward or share this email.",
  };
}

/** After the sign-up form on omelora.org. The link signs them in and adds their club. */
export function finishSignUpEmail(url: string): Email {
  return {
    ...magicLinkEmail(url),
    title: "Finish signing up your club",
    preview: "One more click and your club is in.",
    heading: "Finish signing up your club",
    body: "Click the link below to join the project. It signs you in too, so there\u2019s no password to remember.",
    button: "Join the project",
  };
}
