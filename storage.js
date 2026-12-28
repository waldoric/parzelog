// Datenschicht: einziger Zugriff auf den Speicher (IndexedDB im Browser).
// Listen: o = Objekte, t = Aufgaben, e = Einträge (Fotos liegen im Eintrag).
(() => {
  const open = new Promise((ok, no) => {
    const r = indexedDB.open("parzelog", 1);
    r.onupgradeneeded = () => ["o", "t", "e"].forEach(n => r.result.createObjectStore(n));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const run = async (name, mode, fn) => {
    const t = (await open).transaction(name, mode), req = fn(t.objectStore(name));
    return new Promise((ok, no) => {
      t.oncomplete = () => ok(req.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  };
  window.store = {
    all: async name => {
      const [keys, values] = await Promise.all([
        run(name, "readonly", s => s.getAllKeys()),
        run(name, "readonly", s => s.getAll())
      ]);
      return keys.map((k, i) => [k, values[i]]);
    },
    put: (name, id, value) => run(name, "readwrite", s => s.put(value, id)),
    del: (name, id) => run(name, "readwrite", s => s.delete(id)),
    download: ({ filename, data }) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    }
  };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
})();
