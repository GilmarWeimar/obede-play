const $ = (selector) => document.querySelector(selector);
const form = $('#download-form');
const urlInput = $('#url');
const analyzeButton = $('#analyze');
const details = $('#details');
const qualitySelect = $('#quality');
const folderPath = $('#folder-path');
const downloadButton = $('#download');
const message = $('#message');
let selectedFolder = '';
let analyzedUrl = '';
let analyzedInfo = null;
let selectedFormat = 'mp4';

function fillQualityOptions() {
  qualitySelect.innerHTML = '';
  if (selectedFormat === 'mp3') {
    [320, 256, 192, 128].forEach((bitrate, index) => {
      qualitySelect.add(new Option(`${bitrate} kbps${index === 0 ? ' · Melhor qualidade' : ''}`, bitrate));
    });
    return;
  }

  const preferred = [480, 720, 1080, 1440, 2160];
  const available = (analyzedInfo?.qualities || []).filter((item) => preferred.includes(item.height));
  const options = available.length ? available : (analyzedInfo?.qualities || []);
  options.slice().reverse().forEach((item, index) => {
    qualitySelect.add(new Option(`${item.label}${index === 0 ? ' · Melhor disponível' : ''}`, item.value));
  });
}

function updateFormat(format) {
  selectedFormat = format;
  document.querySelectorAll('.format-option').forEach((button) => {
    const active = button.dataset.format === format;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const isMp3 = format === 'mp3';
  $('#quality-label').textContent = isMp3 ? 'QUALIDADE DO ÁUDIO' : 'QUALIDADE DO VÍDEO';
  $('#quality-hint').textContent = isMp3 ? 'Maior bitrate oferece mais qualidade e gera um arquivo maior.' : 'A melhor disponível até a resolução escolhida.';
  $('#format-hint').textContent = isMp3 ? 'Somente áudio, convertido para MP3.' : 'Vídeo com áudio.';
  $('#folder-hint').textContent = `O arquivo final será salvo no formato ${format.toUpperCase()}.`;
  $('#download-title').textContent = `Baixar em ${format.toUpperCase()}`;
  $('#download-subtitle').textContent = isMp3 ? 'Áudio com capa e metadados' : 'Vídeo + áudio na qualidade escolhida';
  fillQualityOptions();
}

function setLoading(loading) {
  analyzeButton.disabled = loading;
  analyzeButton.innerHTML = loading ? 'Analisando…' : 'Analisar vídeo <span>→</span>';
}

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

function showMessage(text, type = 'success') {
  message.textContent = text;
  message.className = `message ${type === 'error' ? 'error' : ''}`;
}

function cleanError(error) {
  return String(error?.message || error)
    .replace(/^Error invoking remote method '[^']+': Error:\s*/i, '')
    .replace(/^Error:\s*/i, '');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  $('#url-error').textContent = '';
  message.classList.add('hidden');
  setLoading(true);
  try {
    const info = await window.reelGrab.getVideoInfo(urlInput.value.trim());
    analyzedInfo = info;
    analyzedUrl = urlInput.value.trim();
    $('#thumbnail').src = info.thumbnail;
    $('#title').textContent = info.title;
    $('#channel').textContent = info.channel;
    $('#duration').textContent = formatDuration(info.duration);
    fillQualityOptions();
    if (!qualitySelect.options.length) throw new Error('Nenhuma qualidade foi encontrada.');
    details.classList.remove('hidden');
  } catch (error) {
    details.classList.add('hidden');
    $('#url-error').textContent = cleanError(error);
  } finally {
    setLoading(false);
  }
});

document.querySelectorAll('.format-option').forEach((button) => {
  button.addEventListener('click', () => updateFormat(button.dataset.format));
});

$('#folder').addEventListener('click', async () => {
  const folder = await window.reelGrab.selectFolder();
  if (folder) {
    selectedFolder = folder;
    folderPath.textContent = folder;
    folderPath.title = folder;
  }
});

downloadButton.addEventListener('click', async () => {
  if (!selectedFolder) {
    showMessage('Escolha uma pasta de destino antes de baixar.', 'error');
    return;
  }
  message.classList.add('hidden');
  $('#progress-area').classList.remove('hidden');
  $('#cancel').classList.remove('hidden');
  downloadButton.disabled = true;
  try {
    const result = await window.reelGrab.download({
      url: analyzedUrl,
      folder: selectedFolder,
      quality: qualitySelect.value,
      format: selectedFormat
    });
    showMessage(`${result.format.toUpperCase()} concluído! Clique aqui para abrir a pasta.`);
    message.onclick = () => window.reelGrab.openFolder(result.folder);
  } catch (error) {
    showMessage(cleanError(error), 'error');
  } finally {
    downloadButton.disabled = false;
    $('#cancel').classList.add('hidden');
  }
});

$('#cancel').addEventListener('click', () => window.reelGrab.cancel());

window.reelGrab.onProgress(({ percent, speed, eta, status }) => {
  const rounded = Math.min(100, Math.round(percent || 0));
  $('#progress-bar').style.width = `${rounded}%`;
  $('#progress-percent').textContent = `${rounded}%`;
  $('#progress-status').textContent = status || 'Baixando…';
  $('#progress-meta').textContent = [speed && `Velocidade: ${speed}`, eta && `Tempo restante: ${eta}`].filter(Boolean).join('  ·  ');
});
