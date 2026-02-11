type ImageCandidate = {
  url: string;
  width: number;
  height: number;
  filename: string;
  reason: string;
  title: string;
  index: number;
  page: string;
};

export {};

const listEl = document.getElementById('list') as HTMLUListElement;
const statusEl = document.getElementById('status') as HTMLDivElement;
const downloadBtn = document.getElementById('download') as HTMLButtonElement;
const selectAllBtn = document.getElementById('select-all') as HTMLButtonElement;

let items: ImageCandidate[] = [];

async function getActiveTabId(): Promise<number | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

function render() {
  listEl.innerHTML = '';
  if (!items.length) {
    statusEl.textContent = '画像が見つかりませんでした。';
    downloadBtn.disabled = true;
    return;
  }

  statusEl.textContent = `${items.length}件の画像が見つかりました。`;
  downloadBtn.disabled = false;

  for (const item of items) {
    const li = document.createElement('li');
    li.className = 'item';

    const img = document.createElement('img');
    img.src = item.url;
    img.alt = item.title;
    img.loading = 'lazy';

    const meta = document.createElement('div');
    meta.className = 'meta';

    const top = document.createElement('div');
    top.className = 'top';

    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.dataset.filename = item.filename;
    checkbox.dataset.url = item.url;
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(` #${item.index}`));

    const size = document.createElement('div');
    size.className = 'size';
    size.textContent = `${item.width}×${item.height}`;

    top.appendChild(label);
    top.appendChild(size);

    const filename = document.createElement('div');
    filename.className = 'filename';
    filename.textContent = item.filename;

    meta.appendChild(top);
    meta.appendChild(filename);
    const title = document.createElement('div');
    title.className = 'reason';
    title.textContent = item.title || item.page;
    meta.appendChild(title);

    li.appendChild(img);
    li.appendChild(meta);
    listEl.appendChild(li);
  }
}

function getSelectedItems(): Array<{ url: string; filename: string }> {
  const selected: Array<{ url: string; filename: string }> = [];
  const inputs = listEl.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
  inputs.forEach((input) => {
    if (input.checked && input.dataset.url && input.dataset.filename) {
      selected.push({ url: input.dataset.url, filename: input.dataset.filename });
    }
  });
  return selected;
}

async function init() {
  const tabId = await getActiveTabId();
  if (!tabId) {
    statusEl.textContent = 'アクティブなタブが見つかりません。';
    downloadBtn.disabled = true;
    return;
  }

  statusEl.textContent = '画像をスキャン中...';

  chrome.tabs.sendMessage(tabId, { type: 'collect-images' }, (response) => {
    if (chrome.runtime.lastError) {
      statusEl.textContent = 'このページにはアクセスできません。';
      downloadBtn.disabled = true;
      return;
    }

    items = response?.items || [];
    render();
  });
}

selectAllBtn.addEventListener('click', () => {
  const inputs = listEl.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
  const shouldSelect = Array.from(inputs).some((input) => !input.checked);
  inputs.forEach((input) => {
    input.checked = shouldSelect;
  });
});

downloadBtn.addEventListener('click', () => {
  const selected = getSelectedItems();
  if (!selected.length) return;

  downloadBtn.disabled = true;
  chrome.runtime.sendMessage({ type: 'download-images', items: selected }, (response) => {
    const ok = response?.ok ?? 0;
    statusEl.textContent = `ダウンロードを開始しました: ${ok}/${selected.length}`;
    downloadBtn.disabled = false;
  });
});

init();
