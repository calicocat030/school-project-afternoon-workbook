# 암기노트 · Google AI Studio에서 열기

책이나 노트 사진, 붙여넣은 원문에서 Gemini가 암기 문제와 정답지를 만들어요. 완성본은 현재 브라우저의 **내 학습지**에 보관되고, PDF 저장과 인쇄가 가능합니다.

## Google AI Studio Build 미리보기

1. ZIP을 풀고, 안의 파일을 GitHub 저장소에 올립니다. 키나 `.env` 파일은 올리지 않습니다.
2. [Google AI Studio Build](https://aistudio.google.com/apps)에서 **+ → Import from GitHub**로 저장소를 불러옵니다.
3. 미리보기 실행 명령은 `npm run dev`입니다. 자동으로 시작하지 않으면 Build 채팅에 “기존 React 앱과 API를 수정하지 말고, `npm run dev`로 미리보기를 실행해 줘. Gemini 요청은 기존 `/api/worksheet`를 사용해 줘.”라고 입력합니다.
4. 앱의 **Settings → Secrets**에서 `GEMINI_API_KEY`가 제공되는지 확인합니다. AI Studio가 Gemini 앱을 만들 때 자동으로 추가할 수 있지만, 가져온 프로젝트에서 누락됐다면 [Gemini API 키](https://aistudio.google.com/app/apikey)를 AI Studio의 Secrets에만 추가합니다.

이 앱은 React 화면과 Gemini 호출을 같은 Node.js 프로세스에서 실행합니다. 정적 파일만 올리면 Gemini 분석은 작동하지 않습니다. 웹 앱을 이 프로젝트 밖에서 실행하려면 Node.js 22.12 이상에서 `npm ci`와 `npm run dev`를 실행하고, 필요하면 `GEMINI_API_KEY`를 실행 환경의 비밀값으로 넣으세요.

## 사용 방법

- **사진 올리기**에서 JPG·PNG·WebP를 최대 4장 선택하거나, 휴대폰에서 **사진 찍기**를 누릅니다. 데스크톱에서는 사진 찍기가 파일 선택으로 열릴 수 있어요.
- **텍스트 입력**에는 최대 12,000자를 넣을 수 있어요. 사진과 원문을 둘 다 넣으면 함께 분석합니다. 링크를 붙여넣어 웹페이지를 자동으로 읽는 기능은 제공하지 않아요.
- 선택한 개수는 최대 문제 수예요. 읽을 수 있는 내용이 적으면 더 적은 문제가 만들어집니다.
- 완성된 학습지만 이 브라우저에 저장해요. 다른 기기로 동기화되지는 않습니다. 사진과 원문은 생성을 누를 때 Gemini로 전송되므로 민감한 내용은 올리지 마세요.
- 실제 생성 전에 **예시 학습지 보기**에서 정답 표시, PDF 다운로드, 인쇄를 체험할 수 있어요.

출처: [Google AI Studio Build 공식 안내](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
