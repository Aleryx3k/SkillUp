import PDFDocument from "pdfkit";
import fs from "fs";
import crypto from "crypto";
import path from "path";

export class CertificateGenerator {
  public static async generatePDF(
    studentName: string,
    courseTitle: string,
    outputPath: string
  ): Promise<{ path: string; certCode: string }> {
    return new Promise((resolve, reject) => {
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      const doc = new PDFDocument({ size: "A4", layout: "landscape" });
      const writeStream = fs.createWriteStream(outputPath);
      const certCode = crypto.randomBytes(8).toString("hex").toUpperCase();

      doc.pipe(writeStream);
      doc.rect(20, 20, 802, 555).strokeColor("#2563EB").lineWidth(4).stroke();
      doc.rect(30, 30, 782, 535).strokeColor("#1E3A8A").lineWidth(1).stroke();
      doc.fillColor("#1E3A8A").fontSize(36).text("СЕРТИФИКАТ", 0, 100, { align: "center" });
      doc.fontSize(16).fillColor("#4B5563").text("ОБ УСПЕШНОМ ОКОНЧАНИИ КУРСА", 0, 150, { align: "center" });
      doc.fontSize(28).fillColor("#111827").text(studentName, 0, 230, { align: "center" });
      doc.fontSize(16).fillColor("#374151").text("Успешно прошел(а) программу обучения:", 0, 300, { align: "center" });
      doc.fontSize(22).fillColor("#2563EB").text(`«${courseTitle}»`, 0, 340, { align: "center" });
      doc.fontSize(10).fillColor("#9CA3AF").text(`Код проверки: ${certCode}`, 50, 500);
      doc.text(`Дата выдачи: ${new Date().toLocaleDateString("ru-RU")}`, 50, 515);
      doc.end();

      writeStream.on("finish", () => resolve({ path: outputPath, certCode }));
      writeStream.on("error", reject);
    });
  }
}
