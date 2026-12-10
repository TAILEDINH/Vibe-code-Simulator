const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopStorage', {
  readSave: () => ipcRenderer.sendSync('storage:read'),
  writeSave: (json) => Boolean(ipcRenderer.sendSync('storage:write', json)),
  writeSaveAsync: (json) => ipcRenderer.invoke('storage:write-async', json).then(Boolean),
  clearSave: () => Boolean(ipcRenderer.sendSync('storage:clear')),
  getSavePath: () => String(ipcRenderer.sendSync('storage:path') || ''),
});

contextBridge.exposeInMainWorld('desktopInfo', {
  isElectron: true,
  platform: process.platform,
  version: process.versions.electron,
});
