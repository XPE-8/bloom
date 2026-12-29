/* ==========================================================================
   Bloom 2027 — LocalStorage State Store + IndexedDB Media Store
   (Keeps uploaded avatar & vision board photos outside 5MB localStorage!)
   ========================================================================== */
(function () {
  const STATE_KEY = 'bloom2027_state_v2';
  const IDB_NAME = 'bloom2027_media';
  const IDB_STORE = 'images';
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function saveMedia(id, dataUrl) {
    const db = await openDB();
    if (!db) {
      try { localStorage.setItem('bloom_media_' + id, dataUrl); } catch (e) {}
      return true;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(dataUrl, id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) {
        resolve(false);
      }
    });
  }

  async function getMedia(id) {
    if (!id) return null;
    const db = await openDB();
    if (!db) {
      try { return localStorage.getItem('bloom_media_' + id); } catch (e) { return null; }
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function deleteMedia(id) {
    const db = await openDB();
    if (!db) {
      try { localStorage.removeItem('bloom_media_' + id); } catch (e) {}
      return;
    }
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
    } catch (e) {}
  }

  function compressImage(file, maxDim = 960, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('Could not load saved state:', e);
      return null;
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn('Could not persist state:', e);
      return false;
    }
  }

  function clearAll() {
    try { localStorage.removeItem(STATE_KEY); } catch (e) {}
  }

  window.Storage = {
    STATE_KEY,
    loadState,
    saveState,
    clearAll,
    saveMedia,
    getMedia,
    deleteMedia,
    compressImage
  };
})();
