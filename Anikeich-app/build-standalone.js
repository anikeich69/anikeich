// Собирает index-standalone.html: один HTML со встроенными style.css и app-full.js (один запрос к серверу).
const fs = require('fs');
const path = require('path');

const dir = __dirname;
let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'style.css'), 'utf8');
let js = fs.readFileSync(path.join(dir, 'app-full.js'), 'utf8');

// В inline script нельзя писать буквально "</script>" — разбиваем
js = js.replace(/<\/script>/gi, '<\\/script>');

// Заменяем блок критических стилей + ссылку на style.css на полные стили
html = html.replace(
    /<style>\s*\/\* Критические стили[\s\S]*?<\/style>\s*\n\s*<link rel="stylesheet" href="\/style\.css">/,
    '<style>\n' + css + '\n</style>'
);

// Заменяем внешний скрипт на встроенный
html = html.replace(
    /<script src="\/app-full\.js" id="app-js-script" async><\/script>/,
    '<script id="app-js-script">\n' + js + '\n</script>'
);

fs.writeFileSync(path.join(dir, 'index-standalone.html'), html, 'utf8');
console.log('Written index-standalone.html');
