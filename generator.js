const fs = require('fs');
const path = require('path');

// ================= НАСТРОЙКИ КНИГИ =================
const BOOK_ID = 'sherlock-holmes'; // ID для URL папки
const BOOK_TITLE = 'Приключения Шерлока Холмса';
const MAX_LINES_PER_PAGE = 80;    // Максимум строк на одной HTML-странице

// Пути к исходным текстовым файлам
const enPath = path.join(__dirname, 'texts', 'book1_en.txt');
const ruPath = path.join(__dirname, 'texts', 'book1_ru.txt');
const outputDir = path.join(__dirname, 'public', 'books', BOOK_ID);

// ================= ШАБЛОН СТРАНИЦЫ =================
const getHtmlTemplate = (title, content, prevPage, nextPage, chapterListHtml) => `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title} | Параллельный перевод</title>
    <meta name="description" content="Читать книгу ${BOOK_TITLE} с параллельным переводом. Удобное поабзацное сопоставление английского и русского языков.">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; padding: 20px; line-height: 1.6; background: #fafafa; color: #333; }
        .wrapper { max-width: 1000px; margin: 0 auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
        .navigation { display: flex; justify-content: space-between; align-items: center; margin: 20px 0; background: #f4f4f4; padding: 12px; border-radius: 6px; gap: 10px; }
        .navigation a, .navigation button { padding: 8px 16px; text-decoration: none; background: #007bff; color: white; border-radius: 4px; border: none; cursor: pointer; font-size: 14px; }
        .navigation a.disabled { background: #ccc; pointer-events: none; }
        .navigation select { padding: 8px; border-radius: 4px; border: 1px solid #ccc; max-width: 250px; }
        
        .pair-block { padding: 15px 0; border-bottom: 1px dashed #eee; transition: background 0.2s; }
        .pair-block:hover { background: #f9f9f9; }
        .en-text { font-size: 1.15em; font-weight: 500; color: #1a1a1a; }
        .ru-text { font-size: 1.05em; color: #555; margin-top: 6px; }
        
        /* Режимы переключения */
        .interlinear-mode .pair-block { display: block; }
        .columns-mode .pair-block { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
        .columns-mode .ru-text { margin-top: 0; }
        
        h1 { font-size: 1.8em; color: #111; margin-top: 10px; }
        .breadcrumb { font-size: 14px; color: #666; }
        .breadcrumb a { color: #007bff; text-decoration: none; }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="breadcrumb">
            <a href="/">Главная</a> / <a href="../${BOOK_ID}.html">${BOOK_TITLE}</a>
        </div>
        
        <h1>${title}</h1>

        <div class="navigation">
            <div>
                <button onclick="document.getElementById('book-content').className='interlinear-mode'">Подстрочник</button>
                <button onclick="document.getElementById('book-content').className='columns-mode'">Две колонки</button>
            </div>
            
            <!-- Быстрый переход по страницам главы -->
            <select onchange="window.location.href=this.value">
                ${chapterListHtml}
            </select>

            <div>
                <a href="${prevPage}" class="${prevPage ? '' : 'disabled'}">← Назад</a>
                <a href="${nextPage}" class="${nextPage ? '' : 'disabled'}">Вперед →</a>
            </div>
        </div>

        <div id="book-content" class="interlinear-mode">
            ${content}
        </div>

        <div class="navigation" style="margin-top: 40px;">
            <a href="${prevPage}" class="${prevPage ? '' : 'disabled'}">← Предыдущая страница</a>
            <a href="${nextPage}" class="${nextPage ? '' : 'disabled'}">Следующая страница →</a>
        </div>
    </div>
</body>
</html>`;

// ================= ФУНКЦИЯ ПАРСИНГА ТЕКСТА НА ГЛАВЫ =================
function parseChapters(filePath) {
    const text = fs.readFileSync(filePath, 'utf-8');
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    const chapters = [];
    let currentChapter = null;

    lines.forEach(line => {
        // Регулярное выражение ищет слова: Глава, Chapter, Часть, Part или римские цифры в начале строки
        const isChapterHeader = /^(chapter|глава|часть|part|i{1,3}|iv|v|vi{0,3}|ix|x)\b/i.test(line);

        if (isChapterHeader) {
            if (currentChapter) chapters.push(currentChapter);
            currentChapter = { title: line, lines: [] };
        } else {
            if (!currentChapter) {
                // Если текст начался до первой главы (предисловие)
                currentChapter = { title: 'Предисловие', lines: [] };
            }
            currentChapter.lines.push(line);
        }
    });
    if (currentChapter) chapters.push(currentChapter);
    return chapters;
}

// ================= ГЛАВНЫЙ ГЕНЕРАТОР КНИГИ =================
function generateHybridBook() {
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const enChapters = parseChapters(enPath);
    const ruChapters = parseChapters(ruPath);

    const totalChapters = Math.max(enChapters.length, ruChapters.length);
    
    // Структура для хранения информации обо всех сгенерированных файлах (для навигации и оглавления)
    const allPagesGlobal = []; 
    const outputFilesData = [];

    // Этап 1: Разбивка глав на подстраницы и сопоставление языков
    for (let i = 0; i < totalChapters; i++) {
        const enCh = enChapters[i] || { title: `Chapter ${i+1}`, lines: [] };
        const ruCh = ruChapters[i] || { title: `Глава ${i+1}`, lines: [] };

        const chapterTitle = ruCh.title || enCh.title;
        const maxLines = Math.max(enCh.lines.length, ruCh.lines.length);

        let pageIndexWithinChapter = 1;

        // Режем строки текущей главы на блоки по MAX_LINES_PER_PAGE
        for (let startLine = 0; startLine < maxLines; startLine += MAX_LINES_PER_PAGE) {
            const enPageLines = enCh.lines.slice(startLine, startLine + MAX_LINES_PER_PAGE);
            const ruPageLines = ruCh.lines.slice(startLine, startLine + MAX_LINES_PER_PAGE);

            let contentHtml = '';
            const maxPageLines = Math.max(enPageLines.length, ruPageLines.length);

            for (let j = 0; j < maxPageLines; j++) {
                contentHtml += `
                <div class="pair-block">
                    <div class="en-text">${enPageLines[j] || ''}</div>
                    <div class="ru-text">${ruPageLines[j] || ''}</div>
                </div>`;
            }

            // Формируем красивое имя файла: например, "chapter-1-page-2.html"
            const fileName = `ch-${i + 1}-p-${pageIndexWithinChapter}.html`;
            
            // Определяем красивый SEO-заголовок
            const isSubPaged = maxLines > MAX_LINES_PER_PAGE;
            const pageTitle = isSubPaged 
                ? `${chapterTitle} (Страница ${pageIndexWithinChapter})` 
                : chapterTitle;

            outputFilesData.push({
                fileName: fileName,
                chapterIndex: i,
                chapterTitle: chapterTitle,
                pageTitle: pageTitle,
                contentHtml: contentHtml
            });

            pageIndexWithinChapter++;
        }
    }

    // Этап 2: Запись HTML-файлов на диск и связывание ссылок Вперед/Назад
    for (let idx = 0; idx < outputFilesData.length; idx++) {
        const currentData = outputFilesData[idx];

        const prevPage = idx > 0 ? outputFilesData[idx - 1].fileName : '';
        const nextPage = idx < outputFilesData.length - 1 ? outputFilesData[idx + 1].fileName : '';

        // Генерируем выпадающий список (селект) для быстрой навигации внутри текущей книги
        let chapterListHtml = '';
        outputFilesData.forEach(p => {
            const isSelected = p.fileName === currentData.fileName ? 'selected' : '';
            chapterListHtml += `<option value="${p.fileName}" ${isSelected}>${p.pageTitle}</option>`;
        });

        const finalHtml = getHtmlTemplate(
            `${BOOK_TITLE} — ${currentData.pageTitle}`,
            currentData.contentHtml,
            prevPage,
            nextPage,
            chapterListHtml
        );

        fs.writeFileSync(path.join(outputDir, currentData.fileName), finalHtml);
    }

    // Этап 3: Создание единого файла оглавления книги (index.html для роботов)
    let indexLinksHtml = '';
    let lastChapterIdx = -1;

    outputFilesData.forEach(p => {
        // Чтобы оглавление не превратилось в свалку, группируем подстраницы внутри глав
        if (p.chapterIndex !== lastChapterIdx) {
            if (lastChapterIdx !== -1) indexLinksHtml += `</ul></li>`;
            indexLinksHtml += `<li style="margin-top:15px; font-weight:bold;">${p.chapterTitle}<ul>`;
            lastChapterIdx = p.chapterIndex;
        }
        indexLinksHtml += `<li><a href="${BOOK_ID}/${p.fileName}">${p.pageTitle}</a></li>`;
    });
    if (outputFilesData.length > 0) indexLinksHtml += `</ul></li>`;

    const indexHtml = `<!DOCTYPE html>
    <html lang="ru">
    <head>
        <meta charset="UTF-8">
        <title>Книга «${BOOK_TITLE}» с параллельным переводом | Оглавление</title>
    </head>
    <body style="font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; line-height: 1.6;">
        <a href="/">← На главную</a>
        <h1>${BOOK_TITLE}</h1>
        <p>Выберите главу или страницу для начала чтения с параллельным подстрочным переводом:</p>
        <hr>
        <ul style="list-style-type: none; padding-left: 0;">${indexLinksHtml}</ul>
    </body>
    </html>`;
    
    fs.writeFileSync(path.join(__dirname, 'public', 'books', `${BOOK_ID}.html`), indexHtml);
