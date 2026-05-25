// Хранение текущих настроек приложения
let currentRuColor = 'black';

// Инициализация обработчиков событий после полной загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('text-form');
    const colorSelect = document.getElementById('color_select');
    const btnInterlinear = document.getElementById('btn-interlinear');
    const btnColumns = document.getElementById('btn-columns');

    // Навешивание событий на элементы интерфейса
    form.addEventListener('submit', processFiles);
    colorSelect.addEventListener('change', (e) => changeRuColor(e.target.value));
    btnInterlinear.addEventListener('click', () => setMode('interlinear'));
    btnColumns.addEventListener('click', () => setMode('columns'));
});

// Асинхронное чтение текстового файла и парсинг строк
function readFileLines(file) {
    return new Promise((resolve) => {
        if (!file) resolve([]);
        const reader = new FileReader();
        reader.onload = function(e) {
            // Разбиваем текст по переносам строк, делаем trim() и убираем пустые элементы
            const lines = e.target.result.split('\n')
                .map(line => line.trim())
                .filter(line => line.length > 0);
            resolve(lines);
        };
        reader.readAsText(file, 'UTF-8');
    });
}

// Главная функция обработки (заменяет бэкенд Flask)
async function processFiles(event) {
    event.preventDefault(); // Защита от перезагрузки страницы при отправке формы

    const fileEn = document.getElementById('file_en').files[0];
    const fileRu = document.getElementById('file_ru').files[0];

    // Если файлы не выбраны, прекращаем выполнение
    if (!fileEn || !fileRu) return;

    // Читаем файлы параллельно
    const [enLines, ruLines] = await Promise.all([
        readFileLines(fileEn),
        readFileLines(fileRu)
    ]);

    const container = document.getElementById('output_container');
    container.innerHTML = ''; // Стираем заглушку или старый текст

    // Определение максимального количества пар строк
    const maxLength = Math.max(enLines.length, ruLines.length);

    // Генерация структуры разметки (замена шаблонизатора Jinja2)
    for (let i = 0; i < maxLength; i++) {
        const pairBlock = document.createElement('div');
        pairBlock.className = 'pair-block';

        const enDiv = document.createElement('div');
        enDiv.className = 'en-text';
        enDiv.textContent = enLines[i] || ''; // Защита от пустых строк, если файлы разной длины

        const ruDiv = document.createElement('div');
        ruDiv.className = 'ru-text';
        ruDiv.textContent = ruLines[i] || '';
        ruDiv.style.color = currentRuColor;

        pairBlock.appendChild(enDiv);
        pairBlock.appendChild(ruDiv);
        container.appendChild(pairBlock);
    }
}

// Смена цвета текста на лету для текущих и новых блоков
function changeRuColor(colorValue) {
    currentRuColor = colorValue;
    const ruElements = document.querySelectorAll('.ru-text');
    ruElements.forEach(el => {
        el.style.color = colorValue;
    });
}

// Смена CSS-класса сетки отображения (Подстрочник / Колонки)
function setMode(mode) {
    const container = document.getElementById('output_container');
    if (mode === 'interlinear') {
        container.className = 'text-container interlinear-mode';
    } else if (mode === 'columns') {
        container.className = 'text-container columns-mode';
    }
}
