const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 860,
    minWidth: 960,
    minHeight: 600,
    title: 'Devre Analizi v0.1 — İsmail KESMEZ',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    backgroundColor: '#0f1117',
    show: false,
  });

  // Menü çubuğunu gizle (uygulama kendi arayüzünü kullanıyor)
  Menu.setApplicationMenu(null);

  win.loadFile(path.join(__dirname, '../dist/index.html'));

  win.once('ready-to-show', () => win.show());
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
