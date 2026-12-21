import { jsPDF } from 'jspdf';
import { formats, type Worksheet } from './worksheets';

// Canvas uses the same Korean fonts as the screen, so Korean glyphs survive in the PDF.
export async function downloadWorksheet(sheet: Worksheet, includeAnswers: boolean) {
  const font = getComputedStyle(document.body).fontFamily;
  const content = sheet.title + sheet.questions.map(q => q.prompt + q.answer).join('') + '암기노트 이름 날짜 문제 정답지 빈칸 채우기 단답형 퀴즈 계속';
  await Promise.race([
    Promise.allSettled([document.fonts.load(`400 24px ${font}`, content), document.fonts.load(`700 43px ${font}`, content)]),
    new Promise(resolve => window.setTimeout(resolve, 2500)),
  ]);
  const pdf = new jsPDF({ format: 'a4', compress: true });
  const canvas = document.createElement('canvas');
  canvas.width = 1190;
  canvas.height = 1684;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('PDF를 만들지 못했어요.');
  const ctx: CanvasRenderingContext2D = context;
  const left = 96, right = canvas.width - left;
  const segmenter = new Intl.Segmenter('ko', { granularity: 'word' });
  let y = 0, page = 0;
  const fontSize = (size: number, weight = 400) => { ctx.font = `${weight} ${size}px ${font}`; };
  function wrap(value: string, width: number) {
    const lines: string[] = [];
    for (const paragraph of value.split('\n')) {
      let line = '';
      for (const { segment } of segmenter.segment(paragraph)) {
        if (ctx.measureText(line + segment).width > width && line.trim()) { lines.push(line.trimEnd()); line = ''; }
        if (ctx.measureText(segment).width <= width) line += line ? segment : segment.trimStart();
        else for (const char of segment) {
          if (ctx.measureText(line + char).width > width) { lines.push(line); line = ''; }
          line += char;
        }
      }
      lines.push(line.trimEnd());
    }
    return lines;
  }
  function rule(at: number, start = left, end = right) {
    ctx.strokeStyle = '#89968e'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(start, at); ctx.lineTo(end, at); ctx.stroke();
  }
  function finishPage() {
    rule(1548);
    fontSize(22); ctx.fillText(`암기노트  /  ${page}`, left, 1592);
    if (page > 1) pdf.addPage();
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.91), 'JPEG', 0, 0, 210, 297);
  }
  function startPage(section: string, first = false) {
    if (page) finishPage();
    page++;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#172e28';
    fontSize(24, 700); ctx.fillText(`암기노트  /  ${section}`, left, 112);
    fontSize(first ? 43 : 34, 700);
    y = 174;
    for (const line of wrap(sheet.title, right - left)) { ctx.fillText(line, left, y); y += 48; }
    if (first) { fontSize(25); ctx.fillText('이름: __________________    날짜: __________________', left, y + 6); y += 53; }
    rule(y); y += 55;
  }
  function block(label: string, value: string, section: string, answerSpace: boolean) {
    fontSize(30);
    const lines = wrap(value, right - left);
    const height = lines.length * 45 + (answerSpace ? 135 : 76);
    if (y + height > 1520) { startPage(`${section} 계속`); fontSize(30); }
    fontSize(24, 700); ctx.fillText(label, left, y);
    fontSize(30); y += 46;
    for (const line of lines) { ctx.fillText(line, left, y); y += 45; }
    if (answerSpace) { rule(y + 28, left, right); y += 62; }
    y += 18;
  }
  startPage('문제', true);
  sheet.questions.forEach((q, i) => block(`${i + 1}.  ${formats[q.type]}`, q.prompt, '문제', true));
  if (includeAnswers) {
    startPage('정답지');
    sheet.questions.forEach((q, i) => block(`${i + 1}.  ${formats[q.type]}`, q.answer, '정답지', false));
  }
  finishPage();
  const url = URL.createObjectURL(pdf.output('blob'));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sheet.title.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')}_암기학습지.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
