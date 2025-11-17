import { NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function POST(req) {
  try {
    const { tickets, title = "Ticket Report" } = await req.json();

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

      // Logo placeholder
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

    // Summary
    const openCount = tickets.filter((t) => t.status === "Open").length;
    const progressCount = tickets.filter(
      (t) => t.status === "In Progress"
    ).length;
    const resolvedCount = tickets.filter((t) => t.status === "Resolved").length;
    const closedCount = tickets.filter((t) => t.status === "Closed").length;

    const summary = [
      `Total Tickets: ${tickets.length}`,
      `Open: ${openCount}`,
      `In Progress: ${progressCount}`,
      `Resolved: ${resolvedCount}`,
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

    // TABLE HEADER — FIXED SPACING
    const cols = {
      id: 30,
      title: 70,
      status: 220,
      priority: 290,
      requester: 360,
      created: 450,
      sla: 540,
    };

    const headerNames = [
      "ID",
      "Title",
      "Status",
      "Prio",
      "Requester",
      "Created",
      "SLA",
    ];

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

    // ROWS — FIXED LAYOUT
    for (const ticket of tickets) {
      if (y < 70) {
        // Footer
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

      const color = ticket.priority >= 4 ? rgb(0.7, 0, 0) : rgb(0, 0, 0);

      const titleLines = wrapText(ticket.name || ticket.title, 22);
      const rowHeight = titleLines.length * 12;

      // SLA Detection
      let sla = "OK";
      const dateValue = ticket.created_at || ticket.date;
      if (dateValue) {
        const createdAt = new Date(dateValue);
        if (!isNaN(createdAt.getTime())) {
          const age = (Date.now() - createdAt) / (1000 * 60 * 60 * 24);
          if (age > 7 && !["Closed", "Resolved"].includes(ticket.status)) {
            sla = "Breach";
          }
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

      titleLines.forEach((line, i) => {
        page.drawText(line, {
          x: cols.title,
          y: y - i * 12,
          size: 10,
          font,
          color,
        });
      });

      page.drawText(ticket.status, {
        x: cols.status,
        y,
        size: 10,
        font,
        color,
      });

      page.drawText(String(ticket.priority), {
        x: cols.priority,
        y,
        size: 10,
        font,
        color,
      });

      const requesterStr = (ticket.requester || "").toString();
      page.drawText(requesterStr.slice(0, 15), {
        x: cols.requester,
        y,
        size: 10,
        font,
        color,
      });

      const dateStr = (ticket.created_at || ticket.date || "").toString();
      page.drawText(dateStr.slice(0, 12), {
        x: cols.created,
        y,
        size: 10,
        font,
        color,
      });

      page.drawText(sla, {
        x: cols.sla,
        y,
        size: 10,
        font,
        color: sla === "Breach" ? rgb(0.8, 0, 0) : rgb(0, 0.5, 0),
      });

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