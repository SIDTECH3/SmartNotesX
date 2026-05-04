import PDFDocument from "pdfkit";

function safeFilename(name) {
  return String(name || "document")
    .replace(/[/\\?%*:|"<>]/g, "-")
    .slice(0, 80) || "document";
}

export const exportPdf = (req, res) => {
  try {
    const { title = "Document", body = "" } = req.body;

    const text = typeof body === "string" ? body : JSON.stringify(body, null, 2);
    const docTitle = typeof title === "string" ? title : "Document";

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${safeFilename(docTitle)}.pdf"`);

    const doc = new PDFDocument({ margin: 50, bufferPages: true });
    doc.pipe(res);

    doc.fontSize(18).font("Helvetica-Bold").text(docTitle, { underline: true });
    doc.moveDown(1.2);
    doc.fontSize(11).font("Helvetica").text(text, {
      align: "left",
      lineGap: 4,
    });

    doc.end();
  } catch (error) {
    if (!res.headersSent) {
      res.status(500).json({ error: error.message || "PDF generation failed" });
    }
  }
};
