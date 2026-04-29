// Theme switcher
document.addEventListener('DOMContentLoaded', function() {
    // Check for saved theme preference
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    
    // Theme switcher button
    const themeSwitcher = document.createElement('button');
    themeSwitcher.className = 'btn btn-sm btn-outline-secondary position-fixed bottom-0 end-0 m-3';
    themeSwitcher.innerHTML = '<i class="bi bi-moon-fill"></i>';
    themeSwitcher.onclick = toggleTheme;
    document.body.appendChild(themeSwitcher);
});

function toggleTheme() {
    const currentTheme = localStorage.getItem('theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
}

function setTheme(theme) {
    document.body.setAttribute('data-bs-theme', theme);
    const icon = document.querySelector('.theme-switcher i');
    if (icon) {
        icon.className = theme === 'light' ? 'bi bi-moon-fill' : 'bi bi-sun-fill';
    }
}