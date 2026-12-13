const { contextBridge, ipcRenderer, webFrame } = require('electron');

try {
  webFrame.setVisualZoomLevelLimits(1, 1);
} catch {
  // Ignore if unsupported in test environment
}

contextBridge.exposeInMainWorld('desktopStorage', {
  readSave: () => ipcRenderer.sendSync('storage:read'),
  writeSave: (json) => Boolean(ipcRenderer.sendSync('storage:write', json)),
  writeSaveAsync: (json) => ipcRenderer.invoke('storage:write-async', json).then(Boolean),
  clearSave: () => Boolean(ipcRenderer.sendSync('storage:clear')),
  getSavePath: () => String(ipcRenderer.sendSync('storage:path') || ''),
});

contextBridge.exposeInMainWorld('desktopSaveSlots', {
  readIndex: () => ipcRenderer.sendSync('slots:read-index'),
  writeIndex: (json) => Boolean(ipcRenderer.sendSync('slots:write-index', json)),
  readSlot: (slotId) => ipcRenderer.sendSync('slots:read-slot', slotId),
  readSlotBackup: (slotId) => ipcRenderer.sendSync('slots:read-slot-backup', slotId),
  writeSlot: (slotId, json) => Boolean(ipcRenderer.sendSync('slots:write-slot', slotId, json)),
  writeSlotAsync: (slotId, json) => ipcRenderer.invoke('slots:write-slot-async', slotId, json).then(Boolean),
  deleteSlot: (slotId) => Boolean(ipcRenderer.sendSync('slots:delete-slot', slotId)),
  exportSaveDialog: (defaultFileName, jsonContent) =>
    ipcRenderer.invoke('slots:export-dialog', defaultFileName, jsonContent),
  importSaveDialog: () => ipcRenderer.invoke('slots:import-dialog'),
});

contextBridge.exposeInMainWorld('desktopSettings', {
  readSettings: () => ipcRenderer.sendSync('settings:read'),
  writeSettings: (json) => Boolean(ipcRenderer.sendSync('settings:write', json)),
  applyDisplay: (opts) => ipcRenderer.invoke('window:apply-display', opts),
  quitApp: () => ipcRenderer.send('app:quit'),
});

contextBridge.exposeInMainWorld('desktopInfo', {
  isElectron: true,
  platform: process.platform,
  version: process.versions.electron,
});
