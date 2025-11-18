import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function POST(req) {
  try {
    const { tickets, title = "Ticket Report" } = await req.json();

    // Priority label → numeric
    const priorityMap = {
      "Very Low": 1,
      "Low": 2,
      "Medium": 3,
      "High": 4,
      "Very High": 5,
      "Major": 6,
    };

    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let page = pdfDoc.addPage([600, 800]);
    let y = 760;
    let pageNumber = 1;

    const drawHeader = () => {
      page.drawText("TickIT Hub", {
        x: 50,
        y: 760,
        size: 22,
        font: bold,
        color: rgb(0.1, 0.1, 0.3),
      });

      page.drawText(title, {
        x: 50,
        y: 735,
        size: 14,
        font: bold,
      });

      page.drawText(`Generated on: ${new Date().toLocaleString()}`, {
        x: 50,
        y: 720,
        size: 10,
        font,
        color: rgb(0.4, 0.4, 0.4),
      });

      page.drawRectangle({
        x: 480,
        y: 735,
        width: 90,
        height: 40,
        borderColor: rgb(0.7, 0.7, 0.7),
        borderWidth: 1,
      });

      y = 690;
    };

    drawHeader();

    // ---------- SUMMARY COUNTS ----------
    const openCount = tickets.filter((t) => t.status_label === "New").length;
    const progressCount = tickets.filter((t) =>
      ["Processing (assigned)", "Processing (planned)"].includes(t.status_label)
    ).length;
    const resolvedCount = tickets.filter((t) => t.status_label === "Solved").length;
    const closedCount = tickets.filter((t) => t.status_label === "Closed").length;

    const summary = [
      `Total Tickets: ${tickets.length}`,
      `New: ${openCount}`,
      `In Progress: ${progressCount}`,
      `Solved: ${resolvedCount}`,
      `Closed: ${closedCount}`,
    ];

    summary.forEach((line, i) => {
      page.drawText(line, {
        x: 50,
        y: y - i * 15,
        size: 11,
        font,
      });
    });

    y -= 100;

    // ---------- TABLE HEADER ----------
    const cols = {
      id: 30,
      title: 70,
      status: 220,
      priority: 300,
      requester: 380,
      created: 470,
    };

    const headerNames = ["ID", "Title", "Status", "Priority", "Requester", "Created"];

    headerNames.forEach((h, i) => {
      page.drawText(h, {
        x: Object.values(cols)[i],
        y,
        size: 10,
        font: bold,
      });
    });

    y -= 12;

    page.drawLine({
      start: { x: 30, y },
      end: { x: 580, y },
      thickness: 1,
    });

    y -= 18;

    const wrapText = (text, max) => {
      if (!text) return [""];
      if (text.length <= max) return [text];

      const words = text.split(" ");
      let line = "";
      const lines = [];

      for (const w of words) {
        if ((line + w).length > max) {
          lines.push(line.trim());
          line = "";
        }
        line += w + " ";
      }
      lines.push(line.trim());
      return lines;
    };

    // ---------- TABLE ROWS ----------
    for (const ticket of tickets) {
      if (y < 70) {
        page.drawText(`Page ${pageNumber}`, {
          x: 280,
          y: 40,
          size: 10,
          font,
          color: rgb(0.4, 0.4, 0.4),
        });

        pageNumber++;
        page = pdfDoc.addPage([600, 800]);
        drawHeader();
        y = 600;
      }

      const priorityNum = priorityMap[ticket.priority_label] || 3;

      const color =
        priorityNum >= 4 ? rgb(0.7, 0, 0) : rgb(0, 0, 0);

      const titleLines = wrapText(ticket.name, 22);
      const rowHeight = titleLines.length * 12;

      // SLA logic
      const createdAt = new Date(ticket.created_at);
      let sla = "OK";

      if (!isNaN(createdAt.getTime())) {
        const ageDays = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
        if (ageDays > 7 && !["Solved", "Closed"].includes(ticket.status_label)) {
          sla = "Breach";
        }
      }

      // Draw fields
      page.drawText(String(ticket.id), {
        x: cols.id,
        y,
        size: 10,
        font,
        color,
      });

      titleLines.forEach((line, i) =>
        page.drawText(line, {
          x: cols.title,
          y: y - i * 12,
          size: 10,
          font,
        })
      );

      page.drawText(ticket.status_label, {
        x: cols.status,
        y,
        size: 10,
        font,
      });

      page.drawText(String(priorityNum), {
        x: cols.priority,
        y,
        size: 10,
        font,
      });

      page.drawText((ticket._users_requester_label || "").slice(0, 15), {
        x: cols.requester,
        y,
        size: 10,
        font,
      });

      const createdStr = (ticket.created_at || "").slice(0, 16);
      page.drawText(createdStr, {
        x: cols.created,
        y,
        size: 10,
        font,
      });

      // SLA column not included in layout anymore
      // (If you want it back, tell me)

      y -= rowHeight + 12;

      page.drawLine({
        start: { x: 30, y },
        end: { x: 580, y },
        thickness: 0.5,
        color: rgb(0.85, 0.85, 0.85),
      });

      y -= 10;
    }

    page.drawText(`Page ${pageNumber}`, {
      x: 280,
      y: 40,
      size: 10,
      font,
      color: rgb(0.4, 0.4, 0.4),
    });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=ticket-report.pdf",
      },
    });
  } catch (err) {
    console.error("PDF ERROR:", err);
    return NextResponse.json(
      { error: "PDF generation failed" },
      { status: 500 }
    );
  }
}
