const path = require('path');
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { getVideoInfo, startDownload, cancelDownload } = require('./services/downloader');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: '#0b0b10',
    title: 'ObedePlay',
    icon: path.join(__dirname, '..', 'assets', 'obedeplay.ico'),
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  ipcMain.handle('folder:select', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Escolha onde salvar o arquivo',
      properties: ['openDirectory', 'createDirectory']
    });
    return result.canceled ? null : result.filePaths[0];
  });

  ipcMain.handle('folder:open', async (_event, folder) => {
    if (!folder) return;
    const error = await shell.openPath(folder);
    if (error) throw new Error(error);
  });

  ipcMain.handle('video:info', (_event, url) => getVideoInfo(url));
  ipcMain.handle('video:download', (event, options) =>
    startDownload(options, (progress) => event.sender.send('download:progress', progress))
  );
  ipcMain.handle('video:cancel', () => cancelDownload());

  createWindow();
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

