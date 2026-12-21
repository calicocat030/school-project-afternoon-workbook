import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, Camera, ChevronRight, CircleHelp, FileText, FolderOpen, ImagePlus, Plus, Printer, Sparkles, Type, X } from 'lucide-react';
import { dateLabel, example, formats, generateWorksheet, loadWorksheets, MAX_PHOTOS, MAX_TEXT, preparePhoto, saveWorksheet, WorksheetError, type Format, type Photo, type Worksheet } from '../lib/worksheets';
import './study.css';

const ACCEPT = 'image/jpeg,image/png,image/webp';
const counts = [5, 10, 15];

function Illustration() {
  return <div className="hero-art" aria-hidden="true">
    <div className="hero-orbit" /><div className="hero-orbit hero-orbit-inner" />
    <Sparkles className="hero-spark" size={29} strokeWidth={1.5} />
    <div className="paper-rear"><span /><span /><span /><span /></div>
    <div className="paper-front"><div className="paper-tag"><BookOpen size={13} /> 암기노트</div><div className="paper-title">오늘의 학습지</div><div className="paper-line"><b>01</b><i /></div><div className="paper-line"><b>02</b><i /></div><div className="paper-line"><b>03</b><i /></div></div>
    <div className="paper-note">✓</div>
  </div>;
}

function SheetView({ sheet, saved, onBack }: { sheet: Worksheet; saved: boolean; onBack: () => void }) {
  const [answers, setAnswers] = useState(false);
  const [include, setInclude] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  async function download() {
    setDownloading(true); setError('');
    try { const { downloadWorksheet } = await import('../lib/worksheet-pdf'); await downloadWorksheet(sheet, include); }
    catch { setError('PDF를 만들지 못했어요. 다시 시도하거나 인쇄 기능을 이용해 주세요.'); }
    finally { setDownloading(false); }
  }
  return <>
    <div className="no-print sheet-actions">
      <button type="button" className="text-action" onClick={onBack}><ArrowLeft size={17} /> 돌아가기</button>
      <div className="sheet-buttons"><button type="button" className="button secondary" onClick={() => window.print()}><Printer size={17} /> 인쇄</button><button type="button" className="button primary" onClick={download} disabled={downloading}><ArrowDownToLine size={17} /> {downloading ? 'PDF 만드는 중…' : 'PDF 다운로드'}</button></div>
    </div>
    <div className="no-print sheet-status"><p role="status">{sheet.example ? '예시 학습지예요. 다운로드와 인쇄를 체험해 보세요.' : saved ? '이 브라우저의 내 학습지에 저장했어요. AI가 만든 정답은 원문과 비교해 주세요.' : '이 브라우저에 저장하지 못했어요. PDF로 내려받아 보관해 주세요.'}</p><label><input type="checkbox" checked={include} onChange={e => setInclude(e.target.checked)} /> 다운로드·인쇄에 정답지 포함</label></div>
    {error && <p className="error-box no-print" role="alert">{error}</p>}
    <article className="worksheet">
      <header className="worksheet-head"><p><BookOpen size={16} /> 암기노트</p><h1 tabIndex={-1} data-screen-title>{sheet.title}</h1><div>이름: ______________　 날짜: ______________</div></header>
      <h2>문제 <span>{sheet.questions.length}개</span></h2>
      <ol className="questions">{sheet.questions.map((q, index) => <li key={index}><span className="question-number">{String(index + 1).padStart(2, '0')}</span><div><small>{formats[q.type]}</small><p>{q.prompt}</p><div className="answer-line" aria-hidden="true" /></div></li>)}</ol>
      <button type="button" className="button secondary no-print" aria-expanded={answers} onClick={() => setAnswers(!answers)}>{answers ? '정답 가리기' : '정답지 보기'}</button>
      <section className={`answer-key ${answers ? '' : 'answers-hidden'} ${include ? '' : 'no-print'}`}><h2>정답지</h2><ol>{sheet.questions.map((q, index) => <li key={index}>{q.answer}</li>)}</ol></section>
    </article>
  </>;
}

export default function Home() {
  const [screen, setScreen] = useState<'create' | 'library' | 'sheet'>('create');
  const [back, setBack] = useState<'create' | 'library'>('create');
  const [source, setSource] = useState<'photos' | 'text'>('photos');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [text, setText] = useState('');
  const [format, setFormat] = useState<Format>('blank');
  const [count, setCount] = useState(10);
  const [library, setLibrary] = useState(loadWorksheets);
  const [sheet, setSheet] = useState<Worksheet | null>(null);
  const [saved, setSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);

  function navigate(next: typeof screen) {
    setScreen(next);
    requestAnimationFrame(() => { window.scrollTo(0, 0); main.current?.querySelector<HTMLElement>('[data-screen-title]')?.focus({ preventScroll: true }); });
  }
  function open(item: Worksheet, from: typeof back, stored = true) {
    setSheet(item); setBack(from); setSaved(stored); navigate('sheet');
  }
  async function addFiles(files: File[]) {
    if (!files.length || uploading || busy) return;
    const room = MAX_PHOTOS - photos.length;
    if (!room) { setError('사진은 최대 4장까지 올릴 수 있어요.'); return; }
    setUploading(true); setError('');
    const results = await Promise.allSettled(files.slice(0, room).map(preparePhoto));
    setPhotos(current => [...current, ...results.flatMap(result => result.status === 'fulfilled' ? [result.value] : [])]);
    const failed = results.find(result => result.status === 'rejected');
    setError(failed ? failed.reason.message : files.length > room ? '사진은 최대 4장까지 올릴 수 있어요.' : '');
    setUploading(false);
  }
  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.currentTarget.files ?? []);
    e.currentTarget.value = '';
    void addFiles(files);
  }
  function onDrop(e: DragEvent<HTMLDivElement>) { e.preventDefault(); setDragging(false); void addFiles(Array.from(e.dataTransfer.files)); }
  async function create(e: FormEvent) {
    e.preventDefault();
    if (busy || uploading || (!text.trim() && !photos.length)) return;
    setBusy(true); setError('');
    try {
      const newSheet = await generateWorksheet(text, photos, format, count);
      let stored = false;
      try { saveWorksheet(newSheet); setLibrary(loadWorksheets()); stored = true; } catch { /* The worksheet stays available for download. */ }
      setText(''); setPhotos([]); open(newSheet, 'create', stored);
    } catch (err) { setError(err instanceof WorksheetError ? err.message : 'AI 요청을 완료하지 못했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }

  return <div className="study-app">
    <a className="skip-link no-print" href="#study-main">본문으로 건너뛰기</a>
    <aside className="study-sidebar no-print">
      <button type="button" className="study-brand" onClick={() => navigate('create')}><span><BookOpen size={22} /></span><b>암기노트</b></button>
      <nav aria-label="학습 메뉴"><p className="nav-label">내 학습 공간</p>
        <button type="button" className={screen === 'create' ? 'active' : ''} aria-current={screen === 'create' ? 'page' : undefined} onClick={() => navigate('create')}><Plus size={19} />학습지 만들기</button>
        <button type="button" className={screen === 'library' || screen === 'sheet' && back === 'library' ? 'active' : ''} aria-current={screen === 'library' ? 'page' : undefined} onClick={() => navigate('library')}><FolderOpen size={19} />내 학습지</button>
      </nav>
      <div className="sidebar-tip"><BookOpen size={17} /><div><strong>나만의 복습 공간</strong><p>만든 학습지는 이 브라우저에<br />보관돼요.</p></div></div>
    </aside>
    <main className="study-main" id="study-main" ref={main} tabIndex={-1}>
      {screen === 'create' && <>
        <div className="breadcrumbs no-print"><BookOpen size={15} /> 학습 공간 <ChevronRight size={13} /> <b>학습지 만들기</b></div>
        <header className="study-hero">
          <div className="hero-copy"><p className="hero-chip"><Sparkles size={15} /> AI 암기 학습지</p><h1 tabIndex={-1} data-screen-title>읽은 내용을,<br />기억할 문제로.</h1><p>책이나 노트 한 페이지를 올리면<br />AI가 핵심을 뽑아 암기용 학습지로 바꿔줘요.</p></div>
          <Illustration />
        </header>
        <form className="study-form" onSubmit={create}>
          <section className="study-panel" aria-labelledby="source-heading">
            <div className="panel-title"><span><FileText size={20} /></span><div><h2 id="source-heading">학습 자료 추가</h2><p>암기할 페이지의 사진이나 텍스트를 넣어 주세요.</p></div></div>
            <div className="source-switch" role="group" aria-label="자료 입력 방법"><button type="button" aria-pressed={source === 'photos'} onClick={() => setSource('photos')}><ImagePlus size={16} /> 사진 올리기{photos.length ? ` (${photos.length})` : ''}</button><button type="button" aria-pressed={source === 'text'} onClick={() => setSource('text')}><Type size={16} /> 텍스트 입력</button></div>
            <input hidden type="file" ref={gallery} accept={ACCEPT} multiple onChange={onFile} aria-label="사진 파일 선택" />
            <input hidden type="file" ref={camera} accept={ACCEPT} capture="environment" onChange={onFile} aria-label="카메라로 촬영" />
            {source === 'photos' ? <>
              <div className={`drop-zone ${dragging ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); if (!busy && !uploading) setDragging(true); }} onDragLeave={e => { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDragging(false); }} onDrop={onDrop}>
                <span className="upload-mark"><ImagePlus size={24} strokeWidth={1.75} /></span>
                <p><strong>사진을 끌어다 놓으세요</strong></p><p className="upload-help">JPG, PNG, WebP · 최대 4장</p>
                <div className="upload-buttons"><button type="button" className="button secondary" disabled={busy || uploading || photos.length >= MAX_PHOTOS} onClick={() => gallery.current?.click()}><ImagePlus size={16} /> 사진 선택</button><button type="button" className="button secondary" disabled={busy || uploading || photos.length >= MAX_PHOTOS} onClick={() => camera.current?.click()}><Camera size={17} /> 사진 찍기</button></div>
              </div>
              {uploading && <p className="subtle" role="status">사진을 준비하는 중…</p>}
              {photos.length > 0 && <ul className="photo-list">{photos.map(photo => <li key={photo.id}><img src={photo.src} alt="" width="40" height="40" /><span>{photo.name}</span><button type="button" className="icon-button" aria-label={`${photo.name} 제거`} disabled={busy || uploading} onClick={() => { setPhotos(items => items.filter(item => item.id !== photo.id)); setError(''); }}><X size={18} /></button></li>)}</ul>}
            </> : <div className="text-source"><label htmlFor="source-text">암기할 원문</label><textarea id="source-text" name="sourceText" autoComplete="off" rows={5} value={text} maxLength={MAX_TEXT} disabled={busy} onChange={e => setText(e.target.value)} placeholder="예: 물이 수증기로 변하는 현상을 증발이라고 해요…" /><p>{text.length.toLocaleString('ko-KR')} / {MAX_TEXT.toLocaleString('ko-KR')}자</p></div>}
            {photos.length > 0 && text.trim() && <p className="subtle">사진과 텍스트를 함께 분석해요.</p>}
          </section>
          <section className="study-panel settings-panel" aria-labelledby="settings-heading">
            <div className="panel-title"><span><Sparkles size={20} /></span><div><h2 id="settings-heading">학습지 설정</h2><p>문제 유형과 개수를 골라 주세요.</p></div></div>
            <fieldset disabled={busy}><legend>문제 유형</legend><div className="format-options">{(Object.keys(formats) as Format[]).map(key => <label className="option" key={key}><input type="radio" name="format" checked={format === key} onChange={() => setFormat(key)} /><span>{formats[key]}</span></label>)}</div></fieldset>
            <fieldset disabled={busy}><legend>최대 문제 수</legend><div className="count-options">{counts.map(value => <label className="option" key={value}><input type="radio" name="count" checked={count === value} onChange={() => setCount(value)} /><span>{value}문제</span></label>)}</div></fieldset>
            <button type="submit" className="button primary create-button" disabled={busy || uploading || (!photos.length && !text.trim())}><Sparkles size={18} /> {busy ? 'AI가 학습지를 만드는 중…' : 'AI 학습지 만들기'}</button>
            <p className="settings-note" role="status">{busy ? '사진과 원문을 읽고 문제와 정답을 만들고 있어요.' : '만들기를 누르면 자료를 Gemini가 분석해요.'}</p>
            {error && <p className="error-box" role="alert">{error}</p>}
          </section>
        </form>
        <div className="example-bar"><span><CircleHelp size={20} /></span><div><strong>어떤 학습지가 만들어지나요?</strong><p>예시에서 문제와 정답지, PDF와 인쇄를 미리 체험해 보세요.</p></div><button type="button" className="text-action" onClick={() => open(example, 'create')}>예시 학습지 보기 <ArrowRight size={16} /></button></div>
      </>}
      {screen === 'library' && <>
        <div className="breadcrumbs"><BookOpen size={15} /> 학습 공간 <ChevronRight size={13} /> <b>내 학습지</b></div>
        <header className="library-header"><div><h1 tabIndex={-1} data-screen-title>내 학습지</h1><p>만들었던 학습지를 다시 열어 복습하거나 인쇄할 수 있어요.</p></div><button type="button" className="button primary" onClick={() => navigate('create')}><Plus size={18} /> 새 학습지</button></header>
        {library.length ? <ul className="library-list">{library.map(item => <li key={item.id}><button type="button" onClick={() => open(item, 'library')}><span className="library-icon"><FileText size={22} /></span><span><strong>{item.title}</strong><small>{dateLabel(item.createdAt)} · {item.questions.length}문제</small></span><ChevronRight size={19} /></button></li>)}</ul> : <div className="library-empty"><span className="library-icon"><FolderOpen size={25} /></span><h2>아직 만든 학습지가 없어요</h2><p>첫 학습지를 만들면 이곳에 자동으로 보관돼요.</p><button type="button" className="button secondary" onClick={() => open(example, 'library')}>예시 학습지 보기 <ArrowRight size={16} /></button></div>}
        <p className="library-note">학습지는 이 브라우저에만 저장돼요. 브라우저 데이터를 지우기 전에 PDF로 보관해 주세요.</p>
      </>}
      {screen === 'sheet' && sheet && <SheetView key={sheet.id} sheet={sheet} saved={saved} onBack={() => navigate(back)} />}
    </main>
  </div>;
}
