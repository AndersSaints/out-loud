const wait = document.getElementById('wait');
// Opened as a file, browsers block the lessons and YouTube. Say so instead of showing an empty page.
if (location.protocol === 'file:') wait.textContent = 'Open the course through a web address, not as a file. The README file shows how. / Abra o curso por um endereço da web, não como arquivo. O arquivo README mostra como.';
// On a weak connection the app itself may not arrive.
else document.querySelector('script[type=module]').addEventListener('error', () => { wait.textContent = 'The course did not load. Check your connection and reload the page. / O curso não carregou. Verifique a conexão e recarregue a página.'; });
