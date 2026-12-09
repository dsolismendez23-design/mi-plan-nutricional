const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('escritorio', {
  leerDatos: () => ipcRenderer.invoke('datos:leer'),
  guardarDatos: json => ipcRenderer.invoke('datos:guardar', json),
  crearRespaldo: json => ipcRenderer.invoke('respaldo:crear', json),
  respaldoAuto: (json, fecha) => ipcRenderer.invoke('respaldo:auto', json, fecha),
  abrirRespaldo: () => ipcRenderer.invoke('respaldo:abrirArchivo'),
  abrirCarpetaRespaldos: () => ipcRenderer.invoke('respaldo:abrirCarpeta'),
  imprimir: () => ipcRenderer.invoke('imprimir'),
});
