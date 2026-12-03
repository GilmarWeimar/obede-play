const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('reelGrab', {
  selectFolder: () => ipcRenderer.invoke('folder:select'),
  openFolder: (folder) => ipcRenderer.invoke('folder:open', folder),
  getVideoInfo: (url) => ipcRenderer.invoke('video:info', url),
  download: (options) => ipcRenderer.invoke('video:download', options),
  cancel: () => ipcRenderer.invoke('video:cancel'),
  onProgress: (callback) => {
    const listener = (_event, value) => callback(value);
    ipcRenderer.on('download:progress', listener);
    return () => ipcRenderer.removeListener('download:progress', listener);
  }
});

