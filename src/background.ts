const filenameById = new Map<number, string>();

chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  const desired = filenameById.get(item.id);
  if (desired) {
    suggest({ filename: desired, conflictAction: 'overwrite' });
    return;
  }
  suggest();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'download-images') {
    const items: Array<{ url: string; filename: string }> = message.items || [];
    const downloads = items.map((item) => {
      return chrome.downloads.download({
        url: item.url,
        filename: item.filename,
        conflictAction: 'overwrite',
        saveAs: false
      }).then((id) => {
        if (typeof id === 'number') {
          filenameById.set(id, item.filename);
        }
        return id;
      });
    });

    Promise.allSettled(downloads).then((results) => {
      const ok = results.filter((r) => r.status === 'fulfilled').length;
      sendResponse({ ok, total: items.length });
    });

    return true;
  }

  return false;
});
