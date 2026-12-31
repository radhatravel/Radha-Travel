import { toJpeg } from "html-to-image";
import { jsPDF } from "jspdf";
import type { EBillPDFOptions } from "../types";

/**
 * Shared internal builder that captures an A4 DOM element into a jsPDF instance.
 */
async function buildEBillPDF(
  elementId: string,
  options: EBillPDFOptions = {}
): Promise<jsPDF> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`E-Bill element "#${elementId}" was not found in the DOM.`);
  }

  const {
    quality = 0.95,
    pixelRatio = 2,
    backgroundColor = "#ffffff",
  } = options;

  const dataUrl = await toJpeg(element, {
    quality,
    pixelRatio,
    backgroundColor,
    filter: (node) => {
      if (node instanceof HTMLElement && node.classList.contains("no-print")) {
        return false;
      }
      return true;
    },
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  pdf.addImage(dataUrl, "JPEG", 0, 0, pdfWidth, pdfHeight);

  return pdf;
}

/**
 * Captures a rendered A4 DOM element as a high-resolution JPEG embedded inside
 * an A4 portrait PDF and returns a `datauristring` ready for upload or sharing.
 */
export async function generateEBillPDF(
  elementId: string,
  options: EBillPDFOptions = {}
): Promise<string> {
  const pdf = await buildEBillPDF(elementId, options);
  return pdf.output("datauristring");
}

/**
 * Generates an A4 PDF from the target DOM element and triggers a browser download.
 */
export async function downloadEBillPDF(
  elementId: string,
  fileName = "e-bill.pdf",
  options: EBillPDFOptions = {}
): Promise<void> {
  const pdf = await buildEBillPDF(elementId, options);
  pdf.save(fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`);
}
