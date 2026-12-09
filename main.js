const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Datos: AppData\Roaming\Plan de Alimentación\datos.json
const ARCHIVO_DATOS = path.join(app.getPath('userData'), 'datos.json');
// Respaldos: Documentos\Plan de Alimentacion Respaldos
const DIR_RESPALDOS = path.join(app.getPath('documents'), 'Plan de Alimentacion Respaldos');
const MAX_AUTOMATICOS = 60;

function escribirSeguro(file, contenido) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, contenido);
  fs.renameSync(tmp, file);
}

const marcaHora = () => {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
};

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1340,
    height: 880,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#f5f7f2',
    title: 'Plan de Alimentación',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}

ipcMain.handle('datos:leer', () => {
  try { return fs.readFileSync(ARCHIVO_DATOS, 'utf-8'); } catch { return null; }
});
ipcMain.handle('datos:guardar', (_e, json) => { escribirSeguro(ARCHIVO_DATOS, json); return true; });

ipcMain.handle('respaldo:crear', async (_e, json) => {
  fs.mkdirSync(DIR_RESPALDOS, { recursive: true });
  const r = await dialog.showSaveDialog(mainWindow, {
    title: 'Guardar respaldo',
    defaultPath: path.join(DIR_RESPALDOS, `respaldo_plan_${marcaHora()}.json`),
    filters: [{ name: 'Respaldo Plan de Alimentación', extensions: ['json'] }],
  });
  if (r.canceled || !r.filePath) return null;
  escribirSeguro(r.filePath, json);
  return r.filePath;
});

ipcMain.handle('respaldo:auto', (_e, json, fecha) => {
  const dir = path.join(DIR_RESPALDOS, 'Automaticos');
  const file = path.join(dir, `auto_plan_${fecha}.json`);
  escribirSeguro(file, json);
  const viejos = fs.readdirSync(dir).filter(f => /^auto_plan_\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().slice(0, -MAX_AUTOMATICOS);
  for (const f of viejos) fs.unlinkSync(path.join(dir, f));
  return file;
});

ipcMain.handle('respaldo:abrirArchivo', async () => {
  fs.mkdirSync(DIR_RESPALDOS, { recursive: true });
  const r = await dialog.showOpenDialog(mainWindow, {
    title: 'Restaurar respaldo',
    defaultPath: DIR_RESPALDOS,
    properties: ['openFile'],
    filters: [{ name: 'Respaldo Plan de Alimentación', extensions: ['json'] }],
  });
  if (r.canceled || !r.filePaths.length) return null;
  return { nombre: path.basename(r.filePaths[0]), contenido: fs.readFileSync(r.filePaths[0], 'utf-8') };
});

ipcMain.handle('respaldo:abrirCarpeta', () => {
  fs.mkdirSync(DIR_RESPALDOS, { recursive: true });
  return shell.openPath(DIR_RESPALDOS);
});

ipcMain.handle('imprimir', () => new Promise(res => {
  mainWindow.webContents.print({ printBackground: true }, ok => res(ok));
}));
