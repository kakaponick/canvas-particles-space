// The film server's browser on a machine that encodes outside the browser, for a page in Chrome cannot write into
// another program: Electron with one hidden window, whose page is given an encoder (local_encoder.cjs). The film server
// starts it in place of Chrome (findLocalEncoder in space_mcp.mjs) and drives it the same way, over the DevTools socket
// its command line asks for.
const { app, BrowserWindow } = require('electron')
const path = require('node:path')

app.whenReady().then(() => {
  const window = new BrowserWindow({
    show: false,
    width: 1280,
    height: 720,
    // The encoder stands on the page's own window, so frames reach it without a copy
    webPreferences: {
      preload: path.join(__dirname, 'local_encoder.cjs'),
      contextIsolation: false,
      sandbox: false,
      backgroundThrottling: false
    }
  })
  void window.loadURL('about:blank')
})
app.on('window-all-closed', () => app.quit())
