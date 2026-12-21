export const formats = { blank: '빈칸 채우기', short: '단답형', ox: 'O/X 퀴즈', mixed: '섞어서' } as const;
export type Format = keyof typeof formats;
export type Question = { type: Exclude<Format, 'mixed'>; prompt: string; answer: string };
export type Worksheet = { id: string; createdAt: string; title: string; questions: Question[]; example?: boolean };
export type Photo = { id: string; name: string; src: string };
export const MAX_PHOTOS = 4;
export const MAX_TEXT = 12000;
const storageKey = 'amgi-note.worksheets.v1';

export function loadWorksheets(): Worksheet[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

export function saveWorksheet(sheet: Worksheet): void {
  localStorage.setItem(storageKey, JSON.stringify([sheet, ...loadWorksheets().filter(item => item.id !== sheet.id)]));
}

export const example: Worksheet = {
  id: 'example', example: true, createdAt: '', title: '예시 · 물의 순환',
  questions: [
    { type: 'blank', prompt: '물이 수증기로 변해 공기 중으로 올라가는 현상을 ____라고 해요.', answer: '증발' },
    { type: 'blank', prompt: '수증기가 식어 작은 물방울로 바뀌는 현상을 ____이라고 해요.', answer: '응결' },
    { type: 'short', prompt: '구름 속 물방울이 커지면 지상에 어떤 형태로 내릴 수 있나요?', answer: '비, 눈 등 (강수)' },
    { type: 'ox', prompt: '햇빛은 지표의 물이 증발하는 데 필요한 에너지를 공급해요.', answer: 'O — 태양 에너지가 물을 데워 증발을 일으켜요.' },
    { type: 'short', prompt: '빗물이 바다로 돌아가는 경로 한 가지를 적으세요.', answer: '지표를 따라 하천으로 흘러 바다에 도달해요.' },
  ],
};

export async function preparePhoto(file: File): Promise<Photo> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('JPG, PNG, WebP 사진을 올려 주세요.');
  if (file.size > 20 * 1024 * 1024) throw new Error('사진 한 장은 20MB 이하로 올려 주세요.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1900 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error();
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { id: crypto.randomUUID(), name: file.name, src: canvas.toDataURL('image/jpeg', 0.84) };
  } catch { throw new Error('사진을 읽지 못했어요. 다른 사진을 올려 주세요.'); }
  finally { URL.revokeObjectURL(url); }
}

export async function generateWorksheet(text: string, photos: Photo[], type: Format, count: number): Promise<Worksheet> {
  const response = await fetch('/api/worksheet', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(75_000),
    body: JSON.stringify({ text: text.trim(), images: photos.map(photo => ({ mimeType: 'image/jpeg', data: photo.src.split(',')[1] })), type, count }),
  });
  const data = await response.json();
  if (data.error) throw new WorksheetError(data.error);
  if (!response.ok || typeof data.title !== 'string' || !Array.isArray(data.questions) || !data.questions.length) throw new Error();
  return { id: crypto.randomUUID(), createdAt: new Date().toISOString(), title: data.title, questions: data.questions };
}

export class WorksheetError extends Error {}

export const dateLabel = (date: string) => new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(new Date(date));
