const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Статическое обслуживание папки public
app.use(express.static(path.join(__dirname, 'public')));

// Главная страница сайта (если нужна)
app.get('/', (req, res) => {
    res.send('<h1>Добро пожаловать на сайт параллельных книг!</h1><a href="/books/alice-in-wonderland.html">Смотреть книгу</a>');
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
});
