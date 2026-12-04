/* Android (Capacitor) shims for browser features that do not work in a WebView.
   Does nothing when the page runs in a normal browser. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;

  function plugin(name) {
    return (C.Plugins && C.Plugins[name]) || C.registerPlugin(name);
  }
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onloadend = function () { resolve(String(r.result).split(',')[1] || ''); };
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  /* 1. Downloads (backup JSON, CSV exports): <a download href="blob:..">.click()
        -> write to cache, then open the Android share sheet (Save to Files/Drive, send, etc.) */
  function saveBlobUrl(url, filename) {
    var safe = String(filename).replace(/[^\w.\-]+/g, '_');
    return fetch(url)
      .then(function (r) { return r.blob(); })
      .then(blobToBase64)
      .then(function (data) {
        return plugin('Filesystem').writeFile({ path: safe, data: data, directory: 'CACHE' });
      })
      .then(function (res) {
        return plugin('Share').share({ title: safe, url: res.uri, dialogTitle: 'Save or share ' + safe });
      })
      .catch(function (e) {
        if (e && /cancel/i.test(String(e.message || e))) return;
        alert('Could not save file: ' + (e && e.message ? e.message : e));
      });
  }
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && /^blob:/.test(this.href)) {
      saveBlobUrl(this.href, this.getAttribute('download') || 'download');
      return;
    }
    return origClick.apply(this, arguments);
  };

  /* 2. window.open (Gmail compose link) -> system browser */
  var origOpen = window.open;
  window.open = function (url) {
    if (url && /^(https?:|mailto:)/i.test(url)) {
      plugin('Browser').open({ url: url });
      return null;
    }
    return origOpen.apply(window, arguments);
  };

  /* 3. window.print -> Android print dialog (Save as PDF / printer) */
  window.print = function () {
    plugin('PrintPlugin').print().catch(function (e) {
      alert('Print failed: ' + (e && e.message ? e.message : e));
    });
  };
})();
