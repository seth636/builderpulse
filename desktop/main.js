// Command Center desktop shell. Loads the live dashboard in its own window,
// remembers your login, and pops up with Cmd/Ctrl+Shift+Space from anywhere.
const { app, BrowserWindow, globalShortcut, shell } = require('electron');

const URL = process.env.COMMAND_URL || 'https://builderpulse-app-production.up.railway.app/command';
let win;

function create() {
  win = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1100,
    minHeight: 700,
    title: 'Command Center',
    backgroundColor: '#040809',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: { partition: 'persist:command-center', contextIsolation: true, sandbox: true },
  });
  win.loadURL(URL);
  // External links (Ads Manager, GHL, ClickUp, Slack) open in your normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  // Refresh data every 5 minutes while the window is open.
  setInterval(() => win && !win.isDestroyed() && win.webContents.reload(), 5 * 60 * 1000);
}

app.whenReady().then(() => {
  create();
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    if (!win || win.isDestroyed()) return create();
    if (win.isFocused()) win.hide();
    else { win.show(); win.focus(); }
  });
  app.on('activate', () => (BrowserWindow.getAllWindows().length ? win.show() : create()));
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
