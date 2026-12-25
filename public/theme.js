try {
  const theme = localStorage.getItem('oseille-theme')
  if (theme) document.documentElement.dataset.theme = theme
} catch {}
