import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface StudentEntry {
  usn: string;
  name: string;
}

export interface ReportPdfOptions {
  projectTitle?: string;
  guideName?: string;
  academicYear?: string;
  semesterScheme?: string;
  dateText?: string;
  students?: StudentEntry[];
}

interface FontSet {
  serif: string;
  serifBold: string;
  serifItalic: string;
  sans: string;
  sansBold: string;
  mono: string;
  monoBold: string;
}

// 1-inch margins = 72 pt on A4 (595.28 x 841.89 pt) per Micro Project Formatting Guidelines
const MARGIN = 72;

const DEFAULT_STUDENTS: StudentEntry[] = [
  { usn: '1CEXXXXXXX', name: 'Student A' },
  { usn: '1CEXXXXXXX', name: 'Student B' },
  { usn: '1CEXXXXXXX', name: 'Student C' },
];

function registerFonts(doc: PDFKit.PDFDocument): FontSet {
  const candidates = {
    serif: '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',
    serifBold: '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf',
    serifItalic: '/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf',
    sans: '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    sansBold: '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    mono: '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf',
    monoBold: '/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf',
  };

  const resolved: FontSet = {
    serif: 'Times-Roman',
    serifBold: 'Times-Bold',
    serifItalic: 'Times-Italic',
    sans: 'Helvetica',
    sansBold: 'Helvetica-Bold',
    mono: 'Courier',
    monoBold: 'Courier-Bold',
  };

  if (fs.existsSync(candidates.serif)) {
    doc.registerFont('ReportSerif', candidates.serif);
    resolved.serif = 'ReportSerif';
  }
  if (fs.existsSync(candidates.serifBold)) {
    doc.registerFont('ReportSerifBold', candidates.serifBold);
    resolved.serifBold = 'ReportSerifBold';
  }
  if (fs.existsSync(candidates.serifItalic)) {
    doc.registerFont('ReportSerifItalic', candidates.serifItalic);
    resolved.serifItalic = 'ReportSerifItalic';
  }
  if (fs.existsSync(candidates.sans)) {
    doc.registerFont('ReportSans', candidates.sans);
    resolved.sans = 'ReportSans';
  }
  if (fs.existsSync(candidates.sansBold)) {
    doc.registerFont('ReportSansBold', candidates.sansBold);
    resolved.sansBold = 'ReportSansBold';
  }
  if (fs.existsSync(candidates.mono)) {
    doc.registerFont('ReportMono', candidates.mono);
    resolved.mono = 'ReportMono';
  } else if (fs.existsSync('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf')) {
    doc.registerFont('ReportMono', '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf');
    resolved.mono = 'ReportMono';
  }
  if (fs.existsSync(candidates.monoBold)) {
    doc.registerFont('ReportMonoBold', candidates.monoBold);
    resolved.monoBold = 'ReportMonoBold';
  } else if (fs.existsSync('/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf')) {
    doc.registerFont('ReportMonoBold', '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf');
    resolved.monoBold = 'ReportMonoBold';
  }
  return resolved;
}

function drawDoubleFrame(doc: PDFKit.PDFDocument): void {
  const w = doc.page.width;
  const h = doc.page.height;
  doc.save();
  doc.lineWidth(2.0).strokeColor('#0f172a').rect(28, 28, w - 56, h - 56).stroke();
  doc.lineWidth(0.75).strokeColor('#334155').rect(33, 33, w - 66, h - 66).stroke();
  doc.restore();
}

function drawChapterHeaderFooter(
  doc: PDFKit.PDFDocument,
  fonts: FontSet,
  projectTitle: string,
  shortYear: string,
  pageNumber: number
): void {
  const w = doc.page.width;
  const h = doc.page.height;
  const left = MARGIN;
  const right = w - MARGIN;
  const prevTop = doc.page.margins.top;
  const prevBottom = doc.page.margins.bottom;

  doc.save();
  doc.page.margins.top = 0;
  doc.page.margins.bottom = 0;

  // Running top header
  doc.font(fonts.serif).fontSize(10).fillColor('#1e293b');
  doc.text(projectTitle, left, 38, { width: right - left, align: 'left', lineBreak: false });
  doc.lineWidth(0.85).strokeColor('#0f172a').moveTo(left, 54).lineTo(right, 54).stroke();

  // Bottom footer with Page Number centered at bottom centre per CEC formatting rules
  const footerLineY = h - 54;
  doc.lineWidth(0.85).strokeColor('#0f172a').moveTo(left, footerLineY).lineTo(right, footerLineY).stroke();
  doc.font(fonts.serif).fontSize(10).fillColor('#1e293b');
  doc.text('Dept. of CSE, CEC', left, footerLineY + 8, { width: 160, align: 'left', lineBreak: false });
  doc.font(fonts.serifBold).fontSize(11).fillColor('#0f172a').text(String(pageNumber), left, footerLineY + 7, {
    width: right - left,
    align: 'center',
    lineBreak: false,
  });
  doc.font(fonts.serif).fontSize(10).fillColor('#1e293b').text(`1BCS302 · ${shortYear}`, left, footerLineY + 8, {
    width: right - left,
    align: 'right',
    lineBreak: false,
  });

  doc.page.margins.top = prevTop;
  doc.page.margins.bottom = prevBottom;
  doc.restore();
}

function drawRomanFooter(doc: PDFKit.PDFDocument, fonts: FontSet, numeral: string): void {
  const prevBottom = doc.page.margins.bottom;
  doc.save();
  doc.page.margins.bottom = 0;
  doc.font(fonts.serif).fontSize(11).fillColor('#1e293b').text(numeral, MARGIN, doc.page.height - 46, {
    width: doc.page.width - MARGIN * 2,
    align: 'center',
    lineBreak: false,
  });
  doc.page.margins.bottom = prevBottom;
  doc.restore();
}

function ensureSpace(doc: PDFKit.PDFDocument, neededHeight: number): void {
  if (doc.y + neededHeight > doc.page.height - MARGIN) {
    doc.addPage();
  }
}

// Guidelines: Headings 14 pt bold
function drawChapterHeading(
  doc: PDFKit.PDFDocument,
  fonts: FontSet,
  chapterNum: number,
  title: string,
  atTopOfPage = true
): void {
  const contentWidth = doc.page.width - MARGIN * 2;
  const startY = atTopOfPage ? MARGIN : doc.y + 8;
  doc.font(fonts.serifBold).fontSize(14).fillColor('#0f172a');
  doc.text(`Chapter ${chapterNum}`, MARGIN, startY, { width: contentWidth, align: 'left' });
  doc.moveDown(0.2);
  doc.font(fonts.serifBold).fontSize(14).fillColor('#0f172a');
  doc.text(title.toUpperCase(), MARGIN, doc.y, { width: contentWidth, align: 'left' });
  doc.moveDown(0.5);
}

// Guidelines: Subheadings 12 pt bold
function drawSectionHeading(doc: PDFKit.PDFDocument, fonts: FontSet, text: string, atTopOfPage = false): void {
  if (!atTopOfPage) {
    ensureSpace(doc, 60);
    doc.moveDown(0.32);
  }
  doc.font(fonts.serifBold).fontSize(12).fillColor('#0f172a').text(text, MARGIN, atTopOfPage ? MARGIN : doc.y, {
    width: doc.page.width - MARGIN * 2,
  });
  doc.moveDown(0.2);
}

// Guidelines: Times New Roman 12 pt, 1.5 line spacing, justified body
function drawBodyParagraph(doc: PDFKit.PDFDocument, fonts: FontSet, text: string): void {
  const contentWidth = doc.page.width - MARGIN * 2;
  doc.font(fonts.serif).fontSize(12).fillColor('#1e293b').text(text, MARGIN, doc.y, {
    width: contentWidth,
    align: 'justify',
    lineGap: 5,
  });
  doc.moveDown(0.35);
}

function drawBullet(doc: PDFKit.PDFDocument, fonts: FontSet, label: string, value: string): void {
  const x = MARGIN + 14;
  const width = doc.page.width - MARGIN * 2 - 14;
  ensureSpace(doc, 42);
  const y = doc.y;
  doc.font(fonts.serifBold).fontSize(12).fillColor('#0f172a').text('\u2022', MARGIN, y);
  doc.font(fonts.serifBold).fontSize(12).fillColor('#0f172a').text(`${label}: `, x, y, {
    continued: true,
    width,
    lineGap: 4.5,
  });
  doc.font(fonts.serif).fontSize(12).fillColor('#1e293b').text(value, {
    width,
    align: 'left',
    lineGap: 4.5,
  });
  doc.moveDown(0.18);
}

function drawTableRow(
  doc: PDFKit.PDFDocument,
  fonts: FontSet,
  y: number,
  colWidths: number[],
  cells: string[],
  options: { isHeader?: boolean; fontSize?: number; padY?: number } = {}
): number {
  const fontSize = options.fontSize ?? 10.5;
  const padY = options.padY ?? 6;
  const padX = 6;
  const fontName = options.isHeader ? fonts.serifBold : fonts.serif;

  doc.font(fontName).fontSize(fontSize);
  let maxTextH = 0;
  cells.forEach((cell, idx) => {
    const h = doc.heightOfString(cell, {
      width: colWidths[idx] - padX * 2,
      lineGap: 2,
    });
    if (h > maxTextH) maxTextH = h;
  });

  const rowH = Math.max(22, maxTextH + padY * 2);
  let curX = MARGIN;

  cells.forEach((cell, idx) => {
    const colW = colWidths[idx];
    doc.save();
    doc
      .rect(curX, y, colW, rowH)
      .fillAndStroke(options.isHeader ? '#e2e8f0' : '#ffffff', '#64748b');
    doc.restore();
    doc
      .font(idx === 0 && !options.isHeader ? fonts.serifBold : fontName)
      .fontSize(fontSize)
      .fillColor('#0f172a')
      .text(cell, curX + padX, y + padY, {
        width: colW - padX * 2,
        lineGap: 2,
      });
    curX += colW;
  });

  return y + rowH;
}

// Fig 4.1: UML Class Diagram (compact 194 pt height so Ch 4 fits on 1 dedicated page)
function drawUmlClassDiagram(doc: PDFKit.PDFDocument, fonts: FontSet, startY: number): number {
  const x = MARGIN;
  const w = doc.page.width - MARGIN * 2;
  const totalH = 194;

  doc.save();
  doc.roundedRect(x, startY, w, totalH, 6).fillAndStroke('#f8fafc', '#cbd5e1');

  const boxGap = 10;
  const halfW = (w - 24 - boxGap) / 2;
  const leftX = x + 12;
  const rightX = leftX + halfW + boxGap;

  // Box 1 (Top Left): <<enum>> SignalColor / SubGreen / Lane / Route / PhasePattern
  const b1Y = startY + 6;
  const b1H = 88;
  doc.rect(leftX, b1Y, halfW, b1H).fillAndStroke('#ffffff', '#334155');
  doc.rect(leftX, b1Y, halfW, 18).fillAndStroke('#e0f2fe', '#334155');
  doc.font(fonts.sansBold).fontSize(7.2).fillColor('#0c4a6e').text('«enum» SignalColor & Route', leftX + 4, b1Y + 4, {
    width: halfW - 8,
    align: 'center',
  });
  doc.font(fonts.mono).fontSize(6.1).fillColor('#0f172a').text('SignalColor: RED, GREEN, YELLOW', leftX + 6, b1Y + 21, {
    width: halfW - 12,
  });
  doc.text('SubGreen: LEFT_ARROW, STRAIGHT, RIGHT', leftX + 6, b1Y + 30, { width: halfW - 12 });
  doc.text('Lane: Y0, Y1, X0, X1, Z0, Z1, W0, W1', leftX + 6, b1Y + 39, { width: halfW - 12 });
  doc.text('Route: Y0_TO_X0 ... X1_TO_Y1 (12 LHT)', leftX + 6, b1Y + 48, { width: halfW - 12 });
  doc.lineWidth(0.6).strokeColor('#94a3b8').moveTo(leftX, b1Y + 59).lineTo(leftX + halfW, b1Y + 59).stroke();
  doc.font(fonts.monoBold).fontSize(6.1).fillColor('#0f172a').text('+ conflictsWith(other: Route): boolean', leftX + 6, b1Y + 64, {
    width: halfW - 12,
  });
  doc.text('+ getGreenRoutes(): Set<Route>', leftX + 6, b1Y + 75, { width: halfW - 12 });

  // Box 2 (Top Right): JunctionLock (monitor)
  doc.rect(rightX, b1Y, halfW, b1H).fillAndStroke('#ffffff', '#334155');
  doc.rect(rightX, b1Y, halfW, 18).fillAndStroke('#e0f2fe', '#334155');
  doc.font(fonts.sansBold).fontSize(7.2).fillColor('#0c4a6e').text('JunctionLock', rightX + 4, b1Y + 4, {
    width: halfW - 8,
    align: 'center',
  });
  doc.font(fonts.mono).fontSize(6.1).fillColor('#0f172a').text('- activePattern: PhasePattern', rightX + 6, b1Y + 21, {
    width: halfW - 12,
  });
  doc.text('- laneSignals: Map<Lane, SignalColor>', rightX + 6, b1Y + 30, { width: halfW - 12 });
  doc.text('- activeRoutes: Set<Route>', rightX + 6, b1Y + 39, { width: halfW - 12 });
  doc.lineWidth(0.6).strokeColor('#94a3b8').moveTo(rightX, b1Y + 49).lineTo(rightX + halfW, b1Y + 49).stroke();
  doc.font(fonts.monoBold).fontSize(6.1).fillColor('#0f172a').text('+ synchronized acquirePattern(...)', rightX + 6, b1Y + 53, {
    width: halfW - 12,
  });
  doc.text('+ synchronized setLaneColor(Lane, Color)', rightX + 6, b1Y + 61, { width: halfW - 12 });
  doc.text('+ synchronized releaseAll(): void', rightX + 6, b1Y + 69, { width: halfW - 12 });
  doc.text('- verifyNoConflicts(): void', rightX + 6, b1Y + 77, { width: halfW - 12 });

  // Association arrow Box 1 <-> Box 2
  const arrowY1 = b1Y + 44;
  doc.lineWidth(1).strokeColor('#334155').moveTo(leftX + halfW, arrowY1).lineTo(rightX, arrowY1).stroke();
  doc.moveTo(leftX + halfW + 4, arrowY1 - 3).lineTo(leftX + halfW, arrowY1).lineTo(leftX + halfW + 4, arrowY1 + 3).stroke();

  // Box 3 (Bottom Left): TrafficWebServer
  const b2Y = b1Y + b1H + 12;
  const b2H = 82;
  doc.rect(leftX, b2Y, halfW, b2H).fillAndStroke('#ffffff', '#334155');
  doc.rect(leftX, b2Y, halfW, 18).fillAndStroke('#f1f5f9', '#334155');
  doc.font(fonts.sansBold).fontSize(7.2).fillColor('#0f172a').text('TrafficWebServer', leftX + 4, b2Y + 4, {
    width: halfW - 8,
    align: 'center',
  });
  doc.font(fonts.mono).fontSize(6.1).fillColor('#0f172a').text('- sseClients: List<OutputStream>', leftX + 6, b2Y + 22, {
    width: halfW - 12,
  });
  doc.text('- junctionLock: JunctionLock', leftX + 6, b2Y + 31, { width: halfW - 12 });
  doc.lineWidth(0.6).strokeColor('#94a3b8').moveTo(leftX, b2Y + 42).lineTo(leftX + halfW, b2Y + 42).stroke();
  doc.font(fonts.monoBold).fontSize(6.1).fillColor('#0f172a').text('+ main(args: String[]): void', leftX + 6, b2Y + 47, {
    width: halfW - 12,
  });
  doc.text('+ broadcastStep(...): void', leftX + 6, b2Y + 57, { width: halfW - 12 });
  doc.font(fonts.sans).fontSize(6).fillColor('#475569').text('Spawns Thread-Y0, X1, Z1, W0', leftX + 6, b2Y + 69, {
    width: halfW - 12,
  });

  // Box 4 (Bottom Right): SignalController implements Runnable
  doc.rect(rightX, b2Y, halfW, b2H).fillAndStroke('#ffffff', '#334155');
  doc.rect(rightX, b2Y, halfW, 18).fillAndStroke('#dcfce7', '#334155');
  doc.font(fonts.sansBold).fontSize(7.1).fillColor('#14532d').text('SignalController implements Runnable', rightX + 4, b2Y + 4, {
    width: halfW - 8,
    align: 'center',
  });
  doc.font(fonts.mono).fontSize(6.1).fillColor('#0f172a').text('- lock: JunctionLock', rightX + 6, b2Y + 22, {
    width: halfW - 12,
  });
  doc.text('- greenSec, yellowSec, clearanceSec: int', rightX + 6, b2Y + 31, { width: halfW - 12 });
  doc.lineWidth(0.6).strokeColor('#94a3b8').moveTo(rightX, b2Y + 42).lineTo(rightX + halfW, b2Y + 42).stroke();
  doc.font(fonts.monoBold).fontSize(6.1).fillColor('#0f172a').text('+ run(): void', rightX + 6, b2Y + 47, {
    width: halfW - 12,
  });
  doc.text('- countdown(Pattern, Color, sec): void', rightX + 6, b2Y + 57, { width: halfW - 12 });
  doc.text('+ stopController(): void', rightX + 6, b2Y + 67, { width: halfW - 12 });

  // Vertical connection SignalController -> JunctionLock
  const midRightX = rightX + halfW / 2;
  doc.lineWidth(1).strokeColor('#334155').moveTo(midRightX, b2Y).lineTo(midRightX, b1Y + b1H).stroke();
  doc.moveTo(midRightX - 3, b1Y + b1H + 4).lineTo(midRightX, b1Y + b1H).lineTo(midRightX + 3, b1Y + b1H + 4).stroke();
  doc.font(fonts.sans).fontSize(5.8).fillColor('#475569').text('synchronizes on', midRightX + 4, b1Y + b1H + 3);

  // Horizontal connection TrafficWebServer -> SignalController
  const arrowY2 = b2Y + 41;
  doc.lineWidth(1).strokeColor('#334155').moveTo(leftX + halfW, arrowY2).lineTo(rightX, arrowY2).stroke();
  doc.moveTo(rightX - 4, arrowY2 - 3).lineTo(rightX, arrowY2).lineTo(rightX - 4, arrowY2 + 3).stroke();

  doc.restore();
  return startY + totalH + 4;
}

// Fig 4.2: Flowchart & 3-Layer System Architecture (compact 210 pt height so Ch 4 fits on 1 page)
function drawFlowchartAndArchDiagram(doc: PDFKit.PDFDocument, fonts: FontSet, startY: number): number {
  const x = MARGIN;
  const w = doc.page.width - MARGIN * 2;
  const totalH = 210;

  doc.save();
  doc.roundedRect(x, startY, w, totalH, 6).fillAndStroke('#f8fafc', '#cbd5e1');

  const flowW = 205;
  const flowX = x + 10;
  const archX = flowX + flowW + 10;
  const archW = w - flowW - 30;

  // Left Half: Thread Execution Flowchart
  doc.font(fonts.sansBold).fontSize(7.5).fillColor('#0369a1').text('Execution Flowchart (SignalController)', flowX, startY + 6, {
    width: flowW,
    align: 'center',
  });

  const cx = flowX + flowW / 2;
  // Oval: Start
  doc.roundedRect(cx - 56, startY + 19, 112, 16, 8).fillAndStroke('#e0f2fe', '#0284c7');
  doc.font(fonts.sansBold).fontSize(6.4).fillColor('#0f172a').text('Start: Spawn 4 Threads', cx - 54, startY + 23.5, {
    width: 108,
    align: 'center',
  });
  doc.lineWidth(0.9).strokeColor('#475569').moveTo(cx, startY + 35).lineTo(cx, startY + 42).stroke();

  // Rect: acquirePattern
  doc.rect(cx - 68, startY + 42, 136, 17).fillAndStroke('#ffffff', '#334155');
  doc.font(fonts.mono).fontSize(6.1).fillColor('#0f172a').text('lock.acquirePattern(pat, lane)', cx - 66, startY + 47, {
    width: 132,
    align: 'center',
  });

  // Decision Diamond: Conflicts?
  const dCx = cx - 10;
  const dy = startY + 66;
  doc.moveTo(dCx, dy - 7).lineTo(dCx, dy).stroke();
  doc.moveTo(dCx - 3, dy - 3).lineTo(dCx, dy).lineTo(dCx + 3, dy - 3).stroke();
  doc.moveTo(dCx, dy).lineTo(dCx + 46, dy + 14).lineTo(dCx, dy + 28).lineTo(dCx - 46, dy + 14).closePath().fillAndStroke('#fef3c7', '#d97706');
  doc.font(fonts.sansBold).fontSize(6.1).fillColor('#78350f').text('Conflicts?', dCx - 36, dy + 10.5, {
    width: 72,
    align: 'center',
  });

  // Yes -> wait()
  doc.moveTo(dCx + 46, dy + 14).lineTo(flowX + flowW - 35, dy + 14).stroke();
  doc.moveTo(flowX + flowW - 39, dy + 11).lineTo(flowX + flowW - 35, dy + 14).lineTo(flowX + flowW - 39, dy + 17).stroke();
  doc.font(fonts.sansBold).fontSize(5.6).fillColor('#b91c1c').text('YES', dCx + 47, dy + 5.5);
  doc.rect(flowX + flowW - 35, dy + 5, 33, 17).fillAndStroke('#fee2e2', '#dc2626');
  doc.font(fonts.monoBold).fontSize(5.9).fillColor('#7f1d1d').text('wait()', flowX + flowW - 34, dy + 10, {
    width: 31,
    align: 'center',
  });

  // No -> Green countdown
  doc.moveTo(dCx, dy + 28).lineTo(dCx, dy + 36).stroke();
  doc.moveTo(dCx - 3, dy + 32).lineTo(dCx, dy + 36).lineTo(dCx + 3, dy + 32).stroke();
  doc.font(fonts.sansBold).fontSize(5.8).fillColor('#15803d').text('NO', dCx + 4, dy + 28.5);

  const gY = dy + 36;
  doc.rect(cx - 72, gY, 144, 17).fillAndStroke('#dcfce7', '#16a34a');
  doc.font(fonts.mono).fontSize(6).fillColor('#14532d').text('GREEN countdown + sleep(1000L)', cx - 70, gY + 5, {
    width: 140,
    align: 'center',
  });
  doc.moveTo(cx, gY + 17).lineTo(cx, gY + 24).stroke();
  doc.moveTo(cx - 3, gY + 20).lineTo(cx, gY + 24).lineTo(cx + 3, gY + 20).stroke();

  const yY = gY + 24;
  doc.rect(cx - 72, yY, 144, 17).fillAndStroke('#fef9c3', '#ca8a04');
  doc.font(fonts.mono).fontSize(6).fillColor('#713f12').text('YELLOW caution + sleep(1000L)', cx - 70, yY + 5, {
    width: 140,
    align: 'center',
  });
  doc.moveTo(cx, yY + 17).lineTo(cx, yY + 24).stroke();
  doc.moveTo(cx - 3, yY + 20).lineTo(cx, yY + 24).lineTo(cx + 3, yY + 20).stroke();

  const rY = yY + 24;
  doc.rect(cx - 72, rY, 144, 20).fillAndStroke('#fee2e2', '#dc2626');
  doc.font(fonts.mono).fontSize(5.8).fillColor('#7f1d1d').text('releaseAll() -> All-Red (1s)', cx - 70, rY + 2.5, {
    width: 140,
    align: 'center',
  });
  doc.font(fonts.monoBold).fontSize(5.7).fillColor('#7f1d1d').text('notifyAll() & next pattern', cx - 70, rY + 10.5, {
    width: 140,
    align: 'center',
  });

  // Loop back line
  doc.lineWidth(0.8).strokeColor('#475569');
  doc.moveTo(cx - 72, rY + 10).lineTo(flowX + 4, rY + 10).lineTo(flowX + 4, startY + 50.5).lineTo(cx - 68, startY + 50.5).stroke();
  doc.moveTo(cx - 72, startY + 47.5).lineTo(cx - 68, startY + 50.5).lineTo(cx - 72, startY + 53.5).stroke();

  // Right Half: 3-Layer Stack
  doc.font(fonts.sansBold).fontSize(7.5).fillColor('#0369a1').text('3-Layer Workspace Architecture', archX, startY + 6, {
    width: archW,
    align: 'center',
  });

  const layers = [
    {
      title: '01. Java Domain & Lock Layer',
      path: 'backend/java/SignalColor.java · JunctionLock.java',
      desc: 'Enums, SubGreen arrows, conflictsWith(), wait()/notifyAll()',
    },
    {
      title: '02. Multi-Thread & SSE Server',
      path: 'backend/java/SignalController.java · TrafficWebServer.java',
      desc: 'Thread-Y0/X1/Z1/W0 + sleep(1000L) + /api/stream',
    },
    {
      title: '03. Visual Dashboard & Tracker',
      path: 'frontend/components/ · code-tracker/',
      desc: 'JunctionStage (5-Lamp), Code Pointer (→), ThreadTimeline',
    },
  ];
  layers.forEach((layer, idx) => {
    const ly = startY + 21 + idx * 61;
    doc.roundedRect(archX, ly, archW, 50, 4).fillAndStroke('#ffffff', '#94a3b8');
    doc.font(fonts.sansBold).fontSize(7.1).fillColor('#0369a1').text(layer.title, archX + 8, ly + 5, {
      width: archW - 16,
    });
    doc.font(fonts.monoBold).fontSize(6).fillColor('#0f172a').text(layer.path, archX + 8, ly + 17, {
      width: archW - 16,
    });
    doc.font(fonts.sans).fontSize(6.2).fillColor('#334155').text(layer.desc, archX + 8, ly + 31, {
      width: archW - 16,
    });
    if (idx < 2) {
      const amx = archX + archW / 2;
      doc.lineWidth(1).strokeColor('#475569').moveTo(amx, ly + 50).lineTo(amx, ly + 60).stroke();
      doc.moveTo(amx - 3, ly + 56.5).lineTo(amx, ly + 60).lineTo(amx + 3, ly + 56.5).stroke();
    }
  });

  doc.restore();
  return startY + totalH + 4;
}

// Fig 7.1: Live LHT 4-Way Junction with fixed lane assignments and 5-lamp thread cards (188 pt height)
function drawJunctionFigure(doc: PDFKit.PDFDocument, fonts: FontSet, startY: number): number {
  const x = MARGIN;
  const w = doc.page.width - MARGIN * 2;
  const h = 188;
  doc.save();
  doc.roundedRect(x, startY, w, h, 6).fillAndStroke('#f8fafc', '#cbd5e1');

  const jx = x + 10;
  const jy = startY + 11;
  const jSize = 166;
  doc.roundedRect(jx, jy, jSize, jSize, 6).fillAndStroke('#ffffff', '#cbd5e1');

  const cx = jx + jSize / 2;
  const cy = jy + jSize / 2;
  const roadHalf = 23;

  doc.rect(jx + 8, cy - roadHalf, jSize - 16, roadHalf * 2).fill('#1e293b');
  doc.rect(cx - roadHalf, jy + 8, roadHalf * 2, jSize - 16).fill('#1e293b');

  doc.save().lineWidth(0.8).dash(3, { space: 3 }).strokeColor('#facc15');
  doc.moveTo(jx + 10, cy).lineTo(cx - roadHalf, cy).stroke();
  doc.moveTo(cx + roadHalf, cy).lineTo(jx + jSize - 10, cy).stroke();
  doc.moveTo(cx, jy + 10).lineTo(cx, cy - roadHalf).stroke();
  doc.moveTo(cx, cy + roadHalf).lineTo(cx, jy + jSize - 10).stroke();
  doc.restore();

  // Exact Left-Hand Traffic (LHT) lane labels matching JunctionStage.tsx
  doc.font(fonts.monoBold).fontSize(6.5);
  doc.fillColor('#f8fafc').text('x0↑', cx - 19, jy + 12);
  doc.fillColor('#38bdf8').text('x1↓', cx + 5, jy + 12);
  doc.fillColor('#38bdf8').text('w0↑', cx - 19, jy + jSize - 21);
  doc.fillColor('#f8fafc').text('w1↓', cx + 5, jy + jSize - 21);
  doc.fillColor('#38bdf8').text('y0→', jx + 11, cy - 15);
  doc.fillColor('#f8fafc').text('y1←', jx + 11, cy + 8);
  doc.fillColor('#f8fafc').text('z0→', jx + jSize - 28, cy - 15);
  doc.fillColor('#38bdf8').text('z1←', jx + jSize - 28, cy + 8);

  // Active Pattern: X1_RIGHT_Y0_LEFT -> y0->x0 (Left), x1->z0 (Left), x1->y1 (Right)
  doc.save().lineWidth(1.7).strokeColor('#14b8a6');
  // 1) y0 -> x0
  doc.moveTo(cx - roadHalf - 12, cy - 11).quadraticCurveTo(cx - 11, cy - 11, cx - 11, cy - roadHalf - 12).stroke();
  doc.moveTo(cx - 14, cy - roadHalf - 8).lineTo(cx - 11, cy - roadHalf - 13).lineTo(cx - 8, cy - roadHalf - 8).stroke();
  // 2) x1 -> z0
  doc.moveTo(cx + 11, cy - roadHalf - 12).quadraticCurveTo(cx + 11, cy - 11, cx + roadHalf + 12, cy - 11).stroke();
  doc.moveTo(cx + roadHalf + 8, cy - 14).lineTo(cx + roadHalf + 13, cy - 11).lineTo(cx + roadHalf + 8, cy - 8).stroke();
  doc.restore();

  // 3) x1 -> y1
  doc.save().lineWidth(1.7).strokeColor('#0ea5e9');
  doc.moveTo(cx + 11, cy - roadHalf - 12).quadraticCurveTo(cx + 11, cy + 11, cx - roadHalf - 12, cy + 11).stroke();
  doc.moveTo(cx - roadHalf - 8, cy + 8).lineTo(cx - roadHalf - 13, cy + 11).lineTo(cx - roadHalf - 8, cy + 14).stroke();
  doc.restore();

  const rx = jx + jSize + 12;
  const rw = w - jSize - 32;
  doc.font(fonts.sansBold).fontSize(7).fillColor('#0f172a').text(
    'Active Pattern: X1_RIGHT_Y0_LEFT (x1→y1 & y0→x0)',
    rx,
    jy,
    { width: rw }
  );
  doc.font(fonts.sans).fontSize(6.5).fillColor('#475569').text(
    '5-lamp heads: Red (R), Yellow (Y), 3 Sub-Green arrows (← ↑ →).',
    rx,
    jy + 14,
    { width: rw }
  );

  const cards = [
    { thread: 'Thread-Y0 (y0)', state: 'TIMED_WAITING', signal: 'GREEN (←)', color: '#16a34a', lamps: [0, 0, 1, 0, 0] },
    { thread: 'Thread-X1 (x1)', state: 'TIMED_WAITING', signal: 'GREEN (← →)', color: '#16a34a', lamps: [0, 0, 1, 0, 1] },
    { thread: 'Thread-Z1 (z1)', state: 'WAITING', signal: 'RED (STOP)', color: '#dc2626', lamps: [1, 0, 0, 0, 0] },
    { thread: 'Thread-W0 (w0)', state: 'WAITING', signal: 'RED (STOP)', color: '#dc2626', lamps: [1, 0, 0, 0, 0] },
  ];
  const lampLabels = ['R', 'Y', '←', '↑', '→'];

  cards.forEach((card, i) => {
    const cyCard = jy + 29 + i * 34;
    doc.roundedRect(rx, cyCard, rw, 29, 4).fillAndStroke('#ffffff', '#cbd5e1');
    doc.font(fonts.monoBold).fontSize(6.7).fillColor('#0f172a').text(card.thread, rx + 7, cyCard + 4);
    doc.font(fonts.mono).fontSize(6.1).fillColor('#64748b').text(card.state, rx + 7, cyCard + 16);
    doc.font(fonts.monoBold).fontSize(6.5).fillColor(card.color).text(card.signal, rx + 90, cyCard + 4);

    card.lamps.forEach((on, li) => {
      const lx = rx + 97 + li * 20;
      const ly = cyCard + 19;
      const fill = on
        ? li === 0
          ? '#ef4444'
          : li === 1
          ? '#f59e0b'
          : '#22c55e'
        : '#e2e8f0';
      doc.circle(lx, ly, 5.5).fillAndStroke(fill, '#94a3b8');
      doc.font(fonts.sansBold).fontSize(5.5).fillColor(on ? '#ffffff' : '#64748b').text(
        lampLabels[li],
        lx - 5,
        ly - 3,
        { width: 10, align: 'center' }
      );
    });
  });

  doc.restore();
  return startY + h + 4;
}

// Fig 7.2: Code Tracker + Frame Inspector + 4-Lane Thread Timeline (168 pt height)
function drawCodeTrackerAndTimelineFigure(
  doc: PDFKit.PDFDocument,
  fonts: FontSet,
  startY: number
): number {
  const x = MARGIN;
  const w = doc.page.width - MARGIN * 2;
  const h = 168;
  doc.save();
  doc.roundedRect(x, startY, w, h, 6).fillAndStroke('#f8fafc', '#cbd5e1');

  const codeW = w * 0.57;
  doc.roundedRect(x + 10, startY + 8, codeW, 102, 5).fill('#0f172a');
  doc.font(fonts.monoBold).fontSize(6.8).fillColor('#38bdf8').text(
    'code-tracker/ · SignalController.java [Line 55]',
    x + 16,
    startY + 14
  );
  const lines = [
    '52  private void countdown(PhasePattern pat, ...)',
    '53          throws InterruptedException {',
    '54      for (int rem = seconds; rem > 0; rem--) {',
    '55 →        TrafficWebServer.broadcastStep(',
    '56                  Thread.currentThread().getName(),',
    '57                  pat, color, rem);',
    '58          Thread.sleep(1000L);',
    '59      }',
  ];
  lines.forEach((ln, idx) => {
    const ly = startY + 26 + idx * 10;
    if (idx === 3) {
      doc.rect(x + 12, ly - 1.5, codeW - 4, 9.5).fill('#1e3a8a');
    }
    doc.font(fonts.mono).fontSize(5.9).fillColor(idx === 3 ? '#fef08a' : '#cbd5e1').text(ln, x + 15, ly);
  });

  const vx = x + 18 + codeW;
  const vw = w - codeW - 28;
  doc.roundedRect(vx, startY + 8, vw, 102, 5).fillAndStroke('#ffffff', '#cbd5e1');
  doc.font(fonts.sansBold).fontSize(7).fillColor('#0f172a').text('Live Frame & Conflict Guard', vx + 8, startY + 13);
  const vars = [
    ['Thread:', 'Thread-X1 (TIMED_WAITING)'],
    ['Concept:', 'sleep() · Thread.sleep(1000L)'],
    ['Pattern:', 'X1_RIGHT_Y0_LEFT'],
    ['Routes:', 'x1→y1, x1→z0, y0→x0'],
    ['Safety:', 'PASSED (0 conflicts)'],
    ['Blocked:', 'z1 & w0 held RED via wait()'],
  ];
  vars.forEach(([k, v], idx) => {
    const vy = startY + 28 + idx * 13;
    doc.font(fonts.monoBold).fontSize(5.9).fillColor('#475569').text(k, vx + 8, vy);
    doc.font(fonts.mono).fontSize(5.9).fillColor(idx === 4 ? '#15803d' : '#0f172a').text(v, vx + 44, vy, {
      width: vw - 50,
    });
  });

  const ty = startY + 115;
  doc.roundedRect(x + 10, ty, w - 20, 46, 4).fillAndStroke('#ffffff', '#cbd5e1');
  doc.font(fonts.sansBold).fontSize(7).fillColor('#0f172a').text('4-Lane Thread Timeline (Mutual Exclusion Trace)', x + 16, ty + 4);
  const ganttRows = [
    { label: 'Thread-Y0', segs: ['#22c55e', '#f59e0b', '#ef4444', '#22c55e', '#22c55e', '#ef4444'] },
    { label: 'Thread-X1', segs: ['#ef4444', '#ef4444', '#ef4444', '#22c55e', '#f59e0b', '#22c55e'] },
    { label: 'Thread-Z1', segs: ['#22c55e', '#f59e0b', '#ef4444', '#ef4444', '#ef4444', '#ef4444'] },
    { label: 'Thread-W0', segs: ['#ef4444', '#ef4444', '#ef4444', '#ef4444', '#ef4444', '#ef4444'] },
  ];
  const segW = (w - 115) / 6;
  ganttRows.forEach((row, rIdx) => {
    const ry = ty + 15 + rIdx * 7.2;
    doc.font(fonts.mono).fontSize(5.8).fillColor('#334155').text(row.label, x + 16, ry);
    row.segs.forEach((col, cIdx) => {
      doc.rect(x + 76 + cIdx * segW, ry + 0.5, segW - 4, 4.8).fill(col);
    });
  });

  doc.restore();
  return startY + h + 4;
}

export function buildMicroProjectReportPdf(options: ReportPdfOptions = {}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const projectTitle =
      options.projectTitle?.trim() || 'Traffic Signal Simulation System (SignalThread)';
    const guideName = options.guideName?.trim() || 'Prof. Archana Bhat';
    const academicYear = options.academicYear?.trim() || '2026–2027';
    const semesterScheme = options.semesterScheme?.trim() || 'III BE / 2025';
    const shortYear = '2026-27';
    const dateText = options.dateText?.trim() || '____________________';
    const students =
      options.students && options.students.length > 0 ? options.students : DEFAULT_STUDENTS;

    const vtuLogoPath = path.join(__dirname, 'assets', 'vtu_logo.jpg');
    const cecLogoPath = path.join(__dirname, 'assets', 'cec_logo.png');

    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
      bufferPages: true,
      info: {
        Title: `${projectTitle} — VTU Micro Project Report`,
        Author: students.map((s) => `${s.usn} ${s.name}`).join(', '),
        Subject: 'Object-Oriented Programming with Java (1BCS302)',
      },
    });

    const fonts = registerFonts(doc);
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const contentWidth = doc.page.width - MARGIN * 2; // 451.28 pt (with 1-inch margins)

    // ==================== PAGE 1: COVER PAGE ====================
    drawDoubleFrame(doc);
    doc.font(fonts.serifBold).fontSize(15).fillColor('#0f172a').text(
      'VISVESVARAYA TECHNOLOGICAL UNIVERSITY',
      MARGIN,
      54,
      { width: contentWidth, align: 'center' }
    );
    doc.font(fonts.serifBold).fontSize(14).text('BELAGAVI-590018', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });

    if (fs.existsSync(vtuLogoPath)) {
      doc.image(vtuLogoPath, (doc.page.width - 92) / 2, 102, { width: 92, height: 92 });
    }

    doc.font(fonts.serifBold).fontSize(16).fillColor('#0f172a').text(
      'MICRO PROJECT REPORT',
      MARGIN,
      206,
      { width: contentWidth, align: 'center' }
    );
    doc.moveDown(0.25);
    doc.font(fonts.serifBold).fontSize(12).text('On', MARGIN, doc.y, { width: contentWidth, align: 'center' });
    doc.moveDown(0.2);
    doc.font(fonts.serifBold).fontSize(15).fillColor('#0f172a').text(projectTitle, MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.moveDown(0.4);
    doc.font(fonts.serif).fontSize(11.5).fillColor('#334155').text(
      'Submitted in partial fulfilment of the requirements for the subject',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    doc.font(fonts.serifBold).fontSize(12).fillColor('#0f172a').text(
      'OBJECT-ORIENTED PROGRAMMING WITH JAVA (1BCS302)',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    doc.moveDown(0.2);
    doc.font(fonts.serif).fontSize(11).text(`Semester / Scheme: ${semesterScheme}`, MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });

    doc.moveDown(0.7);
    doc.font(fonts.serifBold).fontSize(13).text('Submitted by', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.moveDown(0.4);

    students.forEach((student) => {
      const y = doc.y;
      doc.font(fonts.serif).fontSize(12).fillColor('#0f172a');
      doc.text(student.usn, 165, y, { width: 125, align: 'left' });
      doc.text(student.name, 295, y, { width: 185, align: 'left' });
      doc.moveDown(0.42);
    });

    doc.x = MARGIN;
    doc.moveDown(0.65);
    doc.font(fonts.serifBold).fontSize(11.5).fillColor('#0f172a').text('Under the guidance of', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.moveDown(0.2);
    doc.font(fonts.serifBold).fontSize(13).text(guideName, MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.font(fonts.serif).fontSize(11.5).text('Assistant Professor', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.text('Department of Computer Science and Engineering', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });

    if (fs.existsSync(cecLogoPath)) {
      doc.image(cecLogoPath, (doc.page.width - 82) / 2, doc.y + 8, { width: 82, height: 76 });
      doc.y += 92;
    } else {
      doc.moveDown(1.4);
    }

    doc.font(fonts.serifBold).fontSize(14).fillColor('#0f172a').text('CITY ENGINEERING COLLEGE', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.font(fonts.serif).fontSize(10.5).text(
      'Doddakallasandra, Off Kanakapura Road, Bengaluru-560062',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    doc.text('Affiliated to VTU, Belagavi · Approved by AICTE · Accredited by NAAC with A Grade', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });
    doc.moveDown(0.55);
    doc.font(fonts.serifBold).fontSize(12.5).text(`ACADEMIC YEAR ${academicYear}`, MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });

    // ==================== PAGE 2: CERTIFICATE ====================
    doc.addPage();
    drawDoubleFrame(doc);
    doc.font(fonts.serifBold).fontSize(15).fillColor('#0f172a').text(
      'CITY ENGINEERING COLLEGE',
      MARGIN,
      58,
      { width: contentWidth, align: 'center' }
    );
    doc.moveDown(0.2);
    doc.font(fonts.serifBold).fontSize(12).text(
      'Department of Computer Science and Engineering',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    doc.font(fonts.serif).fontSize(11).text(
      'Doddakallasandra, Off Kanakapura Road, Bengaluru-560062.',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );

    if (fs.existsSync(cecLogoPath)) {
      doc.image(cecLogoPath, (doc.page.width - 84) / 2, 126, { width: 84, height: 78 });
    }

    doc.font(fonts.serifBold).fontSize(12).fillColor('#0f172a').text('MICRO PROJECT', MARGIN, 222, {
      width: contentWidth,
      align: 'center',
    });
    doc.moveDown(0.2);
    doc.font(fonts.serifBold).fontSize(16).text('CERTIFICATE', MARGIN, doc.y, {
      width: contentWidth,
      align: 'center',
    });

    doc.moveDown(0.9);
    doc.font(fonts.serif).fontSize(12).fillColor('#0f172a').text(
      `This is to certify that the Micro Project entitled "${projectTitle}" has been successfully carried out by the following bonafide student(s) of City Engineering College, Bengaluru, under the guidance of ${guideName}, as part of the academic requirements for the subject Object-Oriented Programming with Java (1BCS302), ${semesterScheme}, during the academic year ${academicYear}.`,
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'justify', lineGap: 5 }
    );

    doc.moveDown(1.0);
    students.forEach((student) => {
      const y = doc.y;
      doc.font(fonts.serif).fontSize(12).fillColor('#0f172a');
      doc.text(student.usn, 165, y, { width: 125, align: 'left' });
      doc.text(student.name, 295, y, { width: 185, align: 'left' });
      doc.moveDown(0.45);
    });

    doc.x = MARGIN;
    doc.moveDown(0.95);
    doc.font(fonts.serif).fontSize(12).text(
      'The report presents the design and implementation of a Java-based application demonstrating Core Java and Object-Oriented Programming concepts. It is submitted for academic evaluation (120 Marks).',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'justify', lineGap: 5 }
    );

    const sigY = doc.page.height - 205;
    doc.lineWidth(1.1).strokeColor('#0f172a');
    doc.moveTo(85, sigY).lineTo(240, sigY).stroke();
    doc.moveTo(355, sigY).lineTo(510, sigY).stroke();
    doc.font(fonts.serifBold).fontSize(12).text('Faculty Name & Sign', 85, sigY + 8, {
      width: 155,
      align: 'center',
    });
    doc.text('Head of the Department', 355, sigY + 8, { width: 155, align: 'center' });
    doc.font(fonts.serif).fontSize(11.5).text(`Date: ${dateText}`, 85, sigY + 54);

    // ==================== PAGE 3 (i): ABSTRACT ====================
    doc.addPage();
    doc.font(fonts.serifBold).fontSize(14).fillColor('#0f172a').text('ABSTRACT', MARGIN, MARGIN, {
      width: contentWidth,
      align: 'left',
    });
    doc.moveDown(1.0);
    doc.font(fonts.serif).fontSize(12).fillColor('#1e293b').text(
      'SignalThread is a Java-based Traffic Signal Simulation System engineered to coordinate multi-lane signal transitions and deterministic countdowns at a four-way Left-Hand Traffic (LHT) junction while strictly preventing conflicting green signals. Built around Core Java concurrency and Object-Oriented Programming primitives—Thread, Runnable, Thread.sleep(), enums, and synchronized monitors—the application orchestrates four dedicated lane threads (Thread-Y0, Thread-X1, Thread-Z1, and Thread-W0) across twelve directional routes (y0/y1, x0/x1, z0/z1, w0/w1).',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'justify', lineGap: 6 }
    );
    doc.moveDown(0.7);
    doc.text(
      'The modular Java codebase comprises SignalColor.java (type-safe enums for signal colors, three SubGreen arrow lamps, and the Route.conflictsWith() matrix), JunctionLock.java (synchronized monitor enforcing mutual exclusion via wait() and notifyAll()), SignalController.java (Runnable phase loop), and TrafficWebServer.java (HTTP/SSE telemetry server). Verified across six normal, conflict, and boundary test cases alongside an interactive visual dashboard, the system achieves 100% conflict-free junction scheduling.',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'justify', lineGap: 6 }
    );
    drawRomanFooter(doc, fonts, 'i');

    // ==================== PAGE 4 (ii): TABLE OF CONTENTS & LIST OF FIGURES ====================
    doc.addPage();
    const tocPageIdx = doc.bufferedPageRange().count - 1;
    doc.font(fonts.serifBold).fontSize(14).fillColor('#0f172a').text('TABLE OF CONTENTS', MARGIN, MARGIN, {
      width: contentWidth,
      align: 'left',
    });
    drawRomanFooter(doc, fonts, 'ii');

    // ==================== MAIN CHAPTERS (1 Page Per Chapter: Pages 1–8 -> Total 12 PDF Pages) ====================
    const firstChapterBufferIdx = doc.bufferedPageRange().count;
    const chapterPages: Array<{ num: number; title: string; pageNo: number }> = [];
    const figureEntries: Array<{ figNo: string; title: string; pageNo: number }> = [];

    const currentLogicalPage = (): number =>
      doc.bufferedPageRange().count - firstChapterBufferIdx;

    // --- PAGE 1: CHAPTER 1 — INTRODUCTION ---
    doc.addPage();
    chapterPages.push({ num: 1, title: 'INTRODUCTION', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 1, 'INTRODUCTION', true);
    drawBodyParagraph(
      doc,
      fonts,
      'Urban four-way road intersections require deterministic coordination between competing traffic approaches so crossing vehicle streams never receive simultaneous green signals. In Left-Hand Traffic (LHT) intersections—modeled with eight directional lanes (y0/y1 West, x0/x1 North, z0/z1 East, and w0/w1 South)—inbound approaches must cycle continuously through Green, Yellow caution, and All-Red clearance phases without collision or deadlock.'
    );
    drawBodyParagraph(
      doc,
      fonts,
      'SignalThread implements this real-world synchronization challenge in modular Core Java (1BCS302). Each of the four inbound approaches (y0, x1, z1, w0) is governed by a dedicated Thread object (Thread-Y0, Thread-X1, Thread-Z1, Thread-W0) sharing a single synchronized JunctionLock monitor, while signal aspects, five-lamp sub-green directional arrows, routes, and phase patterns are modeled cleanly using Java enums.'
    );
    drawBodyParagraph(
      doc,
      fonts,
      'To aid classroom demonstration, viva verification, and concurrency debugging, the backend simulation connects seamlessly to an interactive visual dashboard showing live five-lamp directional signal heads, step-by-step Java source line execution tracking, conflict injection testing, and a real-time four-lane thread timeline.'
    );
    drawSectionHeading(doc, fonts, '1.1 Significance & Scope');
    drawBullet(
      doc,
      fonts,
      'Zero Crossing Collisions',
      'Mathematically guarantees via synchronized monitor locks and Route.conflictsWith() invariants that crossing trajectories never illuminate green concurrently.'
    );
    drawBullet(
      doc,
      fonts,
      'Concurrency Observability',
      'Translates invisible JVM thread transitions (RUNNABLE, TIMED_WAITING, WAITING) into clear visual indicators mapped directly to Core Java statements.'
    );

    // --- PAGE 2: CHAPTER 2 — PROBLEM STATEMENT AND OBJECTIVES ---
    doc.addPage();
    chapterPages.push({ num: 2, title: 'PROBLEM STATEMENT AND OBJECTIVES', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 2, 'PROBLEM STATEMENT AND OBJECTIVES', true);
    drawBodyParagraph(
      doc,
      fonts,
      'Assigned Micro Project Problem Statement (No. 26 — Section F: Multithreading): "Develop a Java application to use threads to coordinate signal changes and countdowns at a junction; prevent conflicting green signals." Core Java concepts targeted: Thread, Runnable, Thread.sleep(), and enums.'
    );
    drawSectionHeading(doc, fonts, '2.1 Objectives');
    drawBullet(
      doc,
      fonts,
      'Concurrent Thread Coordination',
      'Assign four independent Thread objects (Thread-Y0, Thread-X1, Thread-Z1, Thread-W0) executing SignalController Runnable across all four inbound LHT approaches.'
    );
    drawBullet(
      doc,
      fonts,
      'Conflict-Free Mutual Exclusion',
      'Enforce Route.conflictsWith() invariants inside a synchronized JunctionLock monitor so crossing trajectories (e.g., y0->z0 vs. w0/x1) remain strictly RED.'
    );
    drawBullet(
      doc,
      fonts,
      'Safe Concurrent Turns',
      'Permit non-conflicting directional movements simultaneously, such as y0->x0 (Left) alongside w0 GREEN and x1->y1 (Right) alongside y0->x0 (Left).'
    );
    drawBullet(
      doc,
      fonts,
      'Five-Lamp Sub-Green Signaling',
      'Extend conventional signals into three directional SubGreen arrow lamps (Left, Straight, Right) alongside RED and YELLOW lamps.'
    );
    drawBullet(
      doc,
      fonts,
      'Deterministic Countdowns & Verification',
      'Use Thread.sleep(1000L) for 1-second phase ticks and validate normal, conflict, and boundary inputs using a 6-case verification suite.'
    );

    // --- PAGE 3: CHAPTER 3 — SYSTEM REQUIREMENTS ---
    doc.addPage();
    chapterPages.push({ num: 3, title: 'SYSTEM REQUIREMENTS', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 3, 'SYSTEM REQUIREMENTS', true);
    drawSectionHeading(doc, fonts, '3.1 Software Requirements');
    drawBullet(doc, fonts, 'Operating System', 'Windows 11 / Ubuntu Linux / macOS (64-bit)');
    drawBullet(doc, fonts, 'Programming Language', 'Core Java (JDK 17+ OOP & Concurrency) paired with TypeScript/React monitor UI');
    drawBullet(doc, fonts, 'JDK Version', 'OpenJDK / Oracle JDK 17 LTS or higher (enums, switch expressions, HttpServer)');
    drawBullet(doc, fonts, 'IDE & Version Control', 'Eclipse / IntelliJ IDEA / Visual Studio Code and Git');
    drawBullet(
      doc,
      fonts,
      'Java Packages Used',
      'com.signalthread.traffic, java.lang (Thread, Runnable), java.util (EnumSet, EnumMap, Map, Set), java.util.concurrent, com.sun.net.httpserver'
    );

    drawSectionHeading(doc, fonts, '3.2 Hardware Requirements');
    drawBullet(doc, fonts, 'Processor', 'Intel Core i3 / AMD Ryzen 3 (1.8 GHz or higher)');
    drawBullet(doc, fonts, 'Memory (RAM)', '4 GB minimum (8 GB recommended)');
    drawBullet(doc, fonts, 'Storage & Display', '500 MB free disk space and standard display (1280x720 or higher)');

    drawSectionHeading(doc, fonts, '3.3 Functional & Non-Functional Requirements');
    drawBullet(
      doc,
      fonts,
      'Functional Safety',
      'Clamp cycle bounds (Green 2–12s, Yellow 1–5s, Clearance 0–4s) and enforce conflict-free lane mutual exclusion on every transition.'
    );
    drawBullet(
      doc,
      fonts,
      'Thread Liveness',
      'Prevent starvation and deadlock by waking blocked worker threads via notifyAll() after each All-Red clearance interval.'
    );

    // --- PAGE 4: CHAPTER 4 — SYSTEM DESIGN ---
    doc.addPage();
    chapterPages.push({ num: 4, title: 'SYSTEM DESIGN', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 4, 'SYSTEM DESIGN', true);
    drawSectionHeading(doc, fonts, '4.1 Functional Modules');
    drawBullet(
      doc,
      fonts,
      'Module 1 — Enum & Route Model (SignalColor.java)',
      'SignalColor, SubGreen (← ↑ →), Lane (x0..w1), 12 LHT Route paths with conflictsWith(), and 8 PhasePattern presets.'
    );
    drawBullet(
      doc,
      fonts,
      'Module 2 — Synchronized Monitor (JunctionLock.java)',
      'Guards junction state via acquirePattern(), setLaneColor(), releaseAll(), wait()/notifyAll(), and verifyNoConflicts().'
    );
    drawBullet(
      doc,
      fonts,
      'Module 3 — Timing Controller & Server (SignalController & TrafficWebServer)',
      'Runs Green/Yellow/All-Red loops with Thread.sleep(1000L) across four worker threads and streams live telemetry via SSE.'
    );

    drawSectionHeading(doc, fonts, '4.2 UML Class Diagram');
    const fig41Page = currentLogicalPage();
    doc.y = drawUmlClassDiagram(doc, fonts, doc.y + 1);
    doc.font(fonts.serifItalic).fontSize(9.5).fillColor('#1e293b').text(
      'Fig 4.1 : UML Class Diagram of SignalThread Core Java Enums, Monitor Lock, and Server Classes',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    figureEntries.push({
      figNo: 'Fig 4.1',
      title: 'UML Class Diagram of SignalThread Core Java Classes and Enums',
      pageNo: fig41Page,
    });

    drawSectionHeading(doc, fonts, '4.3 Execution Flowchart & System Architecture');
    const fig42Page = currentLogicalPage();
    doc.y = drawFlowchartAndArchDiagram(doc, fonts, doc.y + 1);
    doc.font(fonts.serifItalic).fontSize(9.5).fillColor('#1e293b').text(
      'Fig 4.2 : Multi-Threaded Signal Coordination Flowchart and Three-Layer Workspace Architecture',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    figureEntries.push({
      figNo: 'Fig 4.2',
      title: 'Multi-Threaded Signal Coordination Flowchart and Three-Layer Architecture',
      pageNo: fig42Page,
    });

    // --- PAGE 5: CHAPTER 5 — JAVA CONCEPTS USED ---
    doc.addPage();
    chapterPages.push({ num: 5, title: 'JAVA CONCEPTS USED', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 5, 'JAVA CONCEPTS USED', true);
    drawBodyParagraph(
      doc,
      fonts,
      'SignalThread demonstrates seven Core Java and multithreading mechanisms from the 1BCS302 syllabus, mapped below alongside their Course Outcomes.'
    );

    drawSectionHeading(doc, fonts, '5.1 Java Concepts Implementation Table');
    let ty = doc.y + 2;
    const conceptCols = [105, 140, contentWidth - 245];
    ty = drawTableRow(doc, fonts, ty, conceptCols, ['Concept', 'Class / Method', 'Purpose'], {
      isHeader: true,
      fontSize: 10,
      padY: 5,
    });
    const conceptRows: Array<[string, string, string]> = [
      ['java.lang.Thread', 'TrafficWebServer.main() (Thread-Y0..W0)', 'Runs independent worker threads for the four inbound LHT approaches.'],
      ['Runnable Interface', 'SignalController implements Runnable (run())', 'Decouples Green/Yellow/All-Red phase scheduling logic from Thread creation.'],
      ['Thread.sleep(1000L)', 'SignalController.countdown()', 'Pauses active thread for 1 second (TIMED_WAITING) per signal countdown tick.'],
      ['Java Enums & Switch', 'SignalColor, SubGreen, Lane, Route, PhasePattern', 'Ensures type-safe signal states, directional arrows, and Route.conflictsWith().'],
      ['synchronized, wait(), notifyAll()', 'JunctionLock.acquirePattern(), releaseAll()', 'Enforces mutual exclusion so conflicting green routes never run concurrently.'],
      ['Exception Handling', 'InterruptedException, IllegalStateException', 'Handles thread interruption safely and guards against conflict violations.'],
      ['Packages & Collections', 'com.signalthread.traffic, EnumSet, EnumMap', 'Organizes code modularly with O(1) bitmask storage for active lanes/routes.'],
    ];
    for (const row of conceptRows) {
      ty = drawTableRow(doc, fonts, ty, conceptCols, row, { fontSize: 9.5, padY: 4.5 });
    }
    doc.y = ty + 8;

    drawSectionHeading(doc, fonts, '5.2 Indicative Course Outcome (CO) Mapping');
    let coY = doc.y + 2;
    const coCols = [165, 85, contentWidth - 250];
    coY = drawTableRow(doc, fonts, coY, coCols, ['Course Outcome', 'Relevance', 'SignalThread Mapping'], {
      isHeader: true,
      fontSize: 10,
      padY: 5,
    });
    const coRows: Array<[string, string, string]> = [
      ['CO1 – Branching & Looping', 'High', 'Switch expressions in Route.conflictsWith() and countdown loops.'],
      ['CO2 – Classes, Objects & Methods', 'High', 'Modular encapsulation in JunctionLock, SignalController, and server.'],
      ['CO4 – Exceptions & Multithreading', 'Primary', 'Thread, Runnable, sleep(), synchronized wait()/notifyAll(), exceptions.'],
      ['CO5 – Enums & Generic Collections', 'Primary', '5 Java enums paired with typed EnumSet<Route> and EnumMap<Lane>.'],
      ['CO6 – IDE Development & Debugging', 'High', 'Modular package build, test matrix validation, and live Code Tracker.'],
    ];
    for (const row of coRows) {
      coY = drawTableRow(doc, fonts, coY, coCols, row, { fontSize: 9.5, padY: 4.5 });
    }
    doc.y = coY + 6;

    // --- PAGE 6: CHAPTER 6 — IMPLEMENTATION (CONCEPTS & WORKFLOW ON 1 DEDICATED PAGE) ---
    doc.addPage();
    chapterPages.push({ num: 6, title: 'IMPLEMENTATION', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 6, 'IMPLEMENTATION', true);
    drawBodyParagraph(
      doc,
      fonts,
      'SignalThread is implemented inside package com.signalthread.traffic as four Core Java classes. Each module applies specific OOP and concurrency concepts and works together at runtime as detailed below.'
    );

    drawSectionHeading(doc, fonts, '6.1 Signal, Arrow & Route Model (SignalColor.java)');
    drawBullet(
      doc,
      fonts,
      'Concepts & Working',
      'Uses Java enums, EnumSet, and switch expressions to encode SignalColor (RED, YELLOW, GREEN), SubGreen directional arrow lamps (← ↑ →), Lane (y0..w1), 12 LHT Route paths, and 8 PhasePattern presets. Route.conflictsWith() evaluates trajectory intersections in O(1) time.'
    );

    drawSectionHeading(doc, fonts, '6.2 Synchronized Junction Monitor (JunctionLock.java)');
    drawBullet(
      doc,
      fonts,
      'Concepts & Working',
      'Uses synchronized intrinsic locks, wait()/notifyAll(), EnumMap, EnumSet, and IllegalStateException checks. acquirePattern() suspends conflicting lanes cleanly via wait() (WAITING/RED), while releaseAll() resets lanes during clearance and wakes waiting threads with notifyAll().'
    );

    drawSectionHeading(doc, fonts, '6.3 Timed Signal Phase Controller (SignalController.java)');
    drawBullet(
      doc,
      fonts,
      'Concepts & Working',
      'Implements Runnable to decouple scheduling from Thread instances. Clamps durations (Green 2–12s, Yellow 1–5s, Clearance 0–4s), executes 1-second ticks using Thread.sleep(1000L) (TIMED_WAITING), and restores interrupt status cleanly on InterruptedException.'
    );

    drawSectionHeading(doc, fonts, '6.4 Thread Coordinator & Telemetry (TrafficWebServer.java)');
    drawBullet(
      doc,
      fonts,
      'Concepts & Working',
      'Instantiates one shared JunctionLock monitor and launches four named worker threads (Thread-Y0, X1, Z1, W0) alongside an embedded HttpServer streaming live signal heads, countdowns, and thread states over SSE.'
    );

    drawSectionHeading(doc, fonts, '6.5 End-to-End Runtime Workflow Summary');
    let wfY = doc.y + 2;
    const wfCols = [40, 126, 118, contentWidth - 284];
    wfY = drawTableRow(doc, fonts, wfY, wfCols, ['Stage', 'Concept Applied', 'Component', 'Runtime Working Mechanism'], {
      isHeader: true,
      fontSize: 9,
      padY: 3.5,
    });
    const wfRows: Array<[string, string, string, string]> = [
      ['Step 1', 'Thread Instantiation', 'TrafficWebServer', 'Spawns Thread-Y0, X1, Z1, W0 sharing one JunctionLock.'],
      ['Step 2', 'Enum Conflict Check', 'SignalColor & Route', 'Evaluates Route.conflictsWith() and PhasePattern safety.'],
      ['Step 3', 'Monitor wait()/Lock', 'JunctionLock', 'Blocks conflicting lanes (WAITING/RED); locks safe routes.'],
      ['Step 4', 'Thread.sleep(1000L)', 'SignalController', 'Runs Green then Yellow countdown ticks (TIMED_WAITING).'],
      ['Step 5', 'All-Red & notifyAll()', 'JunctionLock', 'Clears to RED, verifies 0 conflicts, wakes waiting threads.'],
    ];
    for (const row of wfRows) {
      wfY = drawTableRow(doc, fonts, wfY, wfCols, row, { fontSize: 8.6, padY: 3 });
    }
    doc.y = wfY + 4;

    // --- PAGE 7: CHAPTER 7 — RESULTS AND SCREENSHOTS (1 DEDICATED PAGE) ---
    doc.addPage();
    chapterPages.push({ num: 7, title: 'RESULTS AND SCREENSHOTS', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 7, 'RESULTS AND SCREENSHOTS', true);
    drawBodyParagraph(
      doc,
      fonts,
      'SignalThread was verified across normal cycles, injected crossing conflicts, and boundary limits. All six test cases passed with zero overlapping green violations.'
    );

    drawSectionHeading(doc, fonts, '7.1 Verification Test Cases (Normal, Conflict & Boundary Inputs)');
    let tcY = doc.y + 1;
    const tcCols = [40, 146, 178, contentWidth - 364];
    tcY = drawTableRow(doc, fonts, tcY, tcCols, ['TC ID', 'Input / Scenario', 'Expected Behavior & Outcome', 'Status'], {
      isHeader: true,
      fontSize: 8.6,
      padY: 3,
    });
    const testCases: Array<[string, string, string, string]> = [
      ['TC-01', 'Normal: EW_STRAIGHT (y0→z0 & z1→y1)', 'East-West green; x1 & w0 strictly RED.', 'PASS'],
      ['TC-02', 'Normal: Y0_LEFT_W0_GREEN (y0→x0 + w0)', 'y0 Left & w0 Green run concurrently.', 'PASS'],
      ['TC-03', 'Normal: X1_RIGHT_Y0_LEFT (x1→y1 + y0→x0)', 'Concurrent turns; z1 & w0 wait RED.', 'PASS'],
      ['TC-04', 'Conflict: Inject w0→x0 during y0→z0', 'Blocked via conflictsWith(); count +1.', 'PASS'],
      ['TC-05', 'Boundary: Green=2s/12s, Clear=0s', 'Clamped safely; 0s clearance advances.', 'PASS'],
      ['TC-06', 'Boundary: Interrupt during sleep()', 'Restores flag; releases monitor lock.', 'PASS'],
    ];
    for (const row of testCases) {
      tcY = drawTableRow(doc, fonts, tcY, tcCols, row, { fontSize: 8.3, padY: 2.8 });
    }
    doc.y = tcY + 4;

    drawSectionHeading(doc, fonts, '7.2 Output Screenshots & Live Thread Trace');
    const fig71Page = currentLogicalPage();
    doc.y = drawJunctionFigure(doc, fonts, doc.y + 1);
    doc.font(fonts.serifItalic).fontSize(9.2).fillColor('#1e293b').text(
      'Fig 7.1: Live LHT 4-Way Junction with 5-Lamp Sub-Green Signal Heads and 4 Thread Cards',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    figureEntries.push({
      figNo: 'Fig 7.1',
      title: 'Live LHT 4-Way Junction with 5-Lamp Sub-Green Heads and Thread Cards',
      pageNo: fig71Page,
    });
    doc.moveDown(0.2);

    const fig72Page = currentLogicalPage();
    doc.y = drawCodeTrackerAndTimelineFigure(doc, fonts, doc.y + 1);
    doc.font(fonts.serifItalic).fontSize(9.2).fillColor('#1e293b').text(
      'Fig 7.2: Live Java Code Execution Pointer, Frame Inspector, and 4-Lane Thread Timeline Output',
      MARGIN,
      doc.y,
      { width: contentWidth, align: 'center' }
    );
    figureEntries.push({
      figNo: 'Fig 7.2',
      title: 'Live Java Code Execution Tracker and 4-Lane Thread Timeline Output',
      pageNo: fig72Page,
    });

    // --- PAGE 8: CHAPTER 8 — CONCLUSION, FUTURE SCOPE & REFERENCES (1 DEDICATED PAGE) ---
    doc.addPage();
    chapterPages.push({ num: 8, title: 'CONCLUSION, FUTURE SCOPE & REFERENCES', pageNo: currentLogicalPage() });
    drawChapterHeading(doc, fonts, 8, 'CONCLUSION, FUTURE SCOPE & REFERENCES', true);
    drawSectionHeading(doc, fonts, '8.1 Conclusion & Learning Outcomes');
    drawBodyParagraph(
      doc,
      fonts,
      'Outcome: SignalThread fulfills Problem Statement #26 by coordinating four concurrent Java threads (Thread-Y0, Thread-X1, Thread-Z1, Thread-W0) across twelve directional LHT paths with five-lamp sub-green signaling and zero conflicting green states.'
    );
    drawBodyParagraph(
      doc,
      fonts,
      'Skills & Limitations: Developed practical proficiency in Java threads (Thread, Runnable, Thread.sleep()), synchronized monitors (wait()/notifyAll()), type-safe enums, EnumSet/EnumMap, and boundary validation. Currently cycle durations remain operator-configured for a single four-way junction.'
    );

    drawSectionHeading(doc, fonts, '8.2 Future Scope');
    drawBullet(
      doc,
      fonts,
      'Adaptive Density Timing',
      'Adjust Green countdown lengths dynamically using real-time lane vehicle queue counters.'
    );
    drawBullet(
      doc,
      fonts,
      'Emergency Preemption & Green Wave',
      'Support priority interrupts for emergency corridors and synchronize adjacent JunctionLock monitors along arterial roads.'
    );

    drawSectionHeading(doc, fonts, '8.3 References');
    drawBullet(
      doc,
      fonts,
      '[1] Oracle Java SE 17 Docs',
      'Concurrency, java.lang.Thread, Runnable, Enum Types & Intrinsic Locks (docs.oracle.com/en/java/javase/17).'
    );
    drawBullet(
      doc,
      fonts,
      '[2] Herbert Schildt',
      'Java: The Complete Reference (12th Edition), McGraw Hill — Enumerations and Multithreaded Programming.'
    );
    drawBullet(
      doc,
      fonts,
      '[3] VTU Syllabus & CEC Guidelines',
      'VTU 1BCS302 (OOP with Java, III BE 2025 Scheme) & City Engineering College CSE Micro Project Guidelines (2026–2027).'
    );

    // ==================== PASS 2: FILL TOC, LOF, AND CHAPTER HEADERS/FOOTERS ====================
    const totalPages = doc.bufferedPageRange().count;

    doc.switchToPage(tocPageIdx);
    doc.font(fonts.serifBold).fontSize(11).fillColor('#0f172a');
    doc.text('Chapter. No.', MARGIN, 108, { width: 85 });
    doc.text('Title of Chapter', MARGIN + 92, 108, { width: 280 });
    doc.text('Page No.', MARGIN + 380, 108, { width: contentWidth - 380, align: 'right' });
    doc.lineWidth(0.75).strokeColor('#cbd5e1').moveTo(MARGIN, 125).lineTo(MARGIN + contentWidth, 125).stroke();

    chapterPages.forEach((ch, idx) => {
      const ry = 138 + idx * 23;
      doc.font(fonts.serif).fontSize(11.5).fillColor('#0f172a');
      doc.text(`Chapter ${ch.num}`, MARGIN, ry, { width: 85 });
      doc.text(ch.title, MARGIN + 92, ry, { width: 295 });
      doc.text(String(ch.pageNo), MARGIN + 380, ry, { width: contentWidth - 380, align: 'right' });
    });

    const lofStartY = 392;
    doc.font(fonts.serifBold).fontSize(14).fillColor('#0f172a').text('LIST OF FIGURES', MARGIN, lofStartY, {
      width: contentWidth,
      align: 'left',
    });
    doc.font(fonts.serifBold).fontSize(11).fillColor('#0f172a');
    doc.text('Figure No.', MARGIN, lofStartY + 34, { width: 75 });
    doc.text('Title', MARGIN + 82, lofStartY + 34, { width: 300 });
    doc.text('Page No.', MARGIN + 385, lofStartY + 34, { width: contentWidth - 385, align: 'right' });
    doc.lineWidth(0.75).strokeColor('#cbd5e1').moveTo(MARGIN, lofStartY + 51).lineTo(MARGIN + contentWidth, lofStartY + 51).stroke();

    figureEntries.forEach((fig, idx) => {
      const ry = lofStartY + 64 + idx * 32;
      doc.font(fonts.serif).fontSize(11).fillColor('#0f172a');
      doc.text(fig.figNo, MARGIN, ry, { width: 75 });
      doc.text(fig.title, MARGIN + 82, ry, { width: 305 });
      doc.text(String(fig.pageNo), MARGIN + 385, ry, { width: contentWidth - 385, align: 'right' });
    });

    for (let p = firstChapterBufferIdx; p < totalPages; p += 1) {
      doc.switchToPage(p);
      drawChapterHeaderFooter(doc, fonts, projectTitle, shortYear, p - firstChapterBufferIdx + 1);
    }

    doc.end();
  });
}
