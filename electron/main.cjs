const { app, BrowserWindow } = require("electron");
const fs = require("fs");
const path = require("path");

const appRoot = app.isPackaged ? process.resourcesPath : path.join(__dirname, "..");
const iconPath = app.isPackaged
  ? path.join(process.resourcesPath, "app.asar.unpacked", "picture", "ICON.png")
  : path.join(appRoot, "picture", "ICON.png");

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: "#05070a",
    ...(fs.existsSync(iconPath) ? { icon: iconPath } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.removeMenu();
  const indexPath = app.isPackaged
    ? path.join(process.resourcesPath, "app.asar", "dist", "index.html")
    : path.join(__dirname, "..", "dist", "index.html");
  win.loadFile(indexPath);
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
