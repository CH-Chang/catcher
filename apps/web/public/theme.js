const theme = localStorage.getItem('catcher:theme');
if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
