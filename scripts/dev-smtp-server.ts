import net from "net";
import fs from "fs";
import path from "path";

/**
 * Lightweight local SMTP test sink for MAISON DE CAKE.
 * Accepts real SMTP connections from Nodemailer, writes every received email
 * as JSON + HTML into `.dev-mail/` so developers and E2E tests can verify
 * real email delivery without external API keys.
 */
const PORT = Number(process.env.DEV_SMTP_PORT || process.env.SMTP_PORT || 2525);
const HOST = "127.0.0.1";
const OUT_DIR = path.resolve(process.cwd(), ".dev-mail");

fs.mkdirSync(OUT_DIR, { recursive: true });

let counter = 0;

const server = net.createServer((socket) => {
  socket.write("220 maison-de-cake.local ESMTP Ready\r\n");

  let inData = false;
  let mailFrom = "";
  const rcptTo: string[] = [];
  let dataBuffer = "";
  let lineBuffer = "";

  socket.on("data", (chunk) => {
    const str = chunk.toString("utf8");
    if (inData) {
      dataBuffer += str;
      const endIdx = dataBuffer.indexOf("\r\n.\r\n");
      if (endIdx !== -1) {
        const rawMessage = dataBuffer.slice(0, endIdx);
        inData = false;
        dataBuffer = "";

        counter += 1;
        const id = `${Date.now()}-${counter}`;
        const subjectMatch = rawMessage.match(/^Subject:\s*(.+)$/im);
        const subject = subjectMatch ? subjectMatch[1].trim() : "(no subject)";

        const record = {
          id,
          receivedAt: new Date().toISOString(),
          from: mailFrom,
          to: rcptTo,
          subject,
          raw: rawMessage,
        };

        fs.writeFileSync(
          path.join(OUT_DIR, `${id}.json`),
          JSON.stringify(record, null, 2),
          "utf8"
        );
        console.log(`[dev-smtp] Captured #${id} -> ${rcptTo.join(", ")} | ${subject}`);
        socket.write(`250 2.0.0 OK queued as ${id}\r\n`);
      }
      return;
    }

    lineBuffer += str;
    const lines = lineBuffer.split("\r\n");
    lineBuffer = lines.pop() ?? "";

    for (const line of lines) {
      const upper = line.toUpperCase();
      if (upper.startsWith("EHLO") || upper.startsWith("HELO")) {
        socket.write("250-maison-de-cake.local\r\n250 OK\r\n");
      } else if (upper.startsWith("MAIL FROM:")) {
        mailFrom = line.slice(10).trim();
        socket.write("250 OK\r\n");
      } else if (upper.startsWith("RCPT TO:")) {
        rcptTo.push(line.slice(8).trim().replace(/[<>]/g, ""));
        socket.write("250 OK\r\n");
      } else if (upper === "DATA") {
        inData = true;
        dataBuffer = "";
        socket.write("354 Start mail input; end with <CRLF>.<CRLF>\r\n");
      } else if (upper === "RSET") {
        mailFrom = "";
        rcptTo.length = 0;
        socket.write("250 OK\r\n");
      } else if (upper === "NOOP") {
        socket.write("250 OK\r\n");
      } else if (upper === "QUIT") {
        socket.write("221 Bye\r\n");
        socket.end();
      } else {
        socket.write("250 OK\r\n");
      }
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[dev-smtp] Listening on smtp://${HOST}:${PORT}`);
  console.log(`[dev-smtp] Captured emails are written to ${OUT_DIR}`);
});
