import jsPDF from "jspdf";
import { saveAs } from "file-saver";
import { Document, Packer, Paragraph, HeadingLevel } from "docx";

export async function exportToPDF(session: any) {
  const pdf = new jsPDF();
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;
  const maxLineWidth = pageWidth - 2 * margin;

  let y = 20;

  // Document Title
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  const titleLines = pdf.splitTextToSize(session.title, maxLineWidth);
  titleLines.forEach((line: string) => {
    if (y > pageHeight - 20) {
      pdf.addPage();
      y = 20;
    }
    pdf.text(line, margin, y);
    y += 8;
  });
  y += 5;

  // Divider Line
  pdf.setDrawColor(200, 200, 200);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 10;

  // Messages Loop
  session.messages.forEach((msg: any) => {
    const roleName = msg.role === "user" ? "User" : (msg.agent ? `AI (${msg.agent})` : "AI");
    
    // Header (User / AI Role)
    if (y > pageHeight - 20) {
      pdf.addPage();
      y = 20;
    }
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(11);
    
    // Distinct colors for user vs AI
    if (msg.role === "user") {
      pdf.setTextColor(37, 99, 235); // Blue
    } else {
      pdf.setTextColor(13, 148, 136); // Teal
    }
    
    pdf.text(roleName, margin, y);
    y += 6;

    // Content Body
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);
    pdf.setTextColor(40, 40, 40); // Dark grey body text
    
    const lines = pdf.splitTextToSize(msg.content || "", maxLineWidth);
    lines.forEach((line: string) => {
      if (y > pageHeight - 20) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(line, margin, y);
      y += 5.5;
    });

    y += 6; // Spacing after message
  });

  const sanitizedFilename = session.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  pdf.save(`${sanitizedFilename}.pdf`);
}

export async function exportToWord(session: any) {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: session.title,
            heading: HeadingLevel.HEADING_1,
          }),
          ...session.messages.flatMap((msg: any) => {
            const role = msg.role === "user" ? "User" : (msg.agent ? `AI (${msg.agent})` : "AI");
            const paragraphs = (msg.content || "").split('\n');
            return [
              new Paragraph({
                text: `${role}:`,
                heading: HeadingLevel.HEADING_3,
              }),
              ...paragraphs.map((p: string) => new Paragraph({ text: p })),
              new Paragraph({ text: "" }) // Spacer paragraph
            ];
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const sanitizedFilename = session.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  saveAs(blob, `${sanitizedFilename}.docx`);
}
