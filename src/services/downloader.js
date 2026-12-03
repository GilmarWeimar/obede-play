const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');

let activeProcess = null;

function isSupportedUrl(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, '');
    return ['youtube.com', 'm.youtube.com', 'youtu.be'].includes(host);
  } catch { return false; }
}

function normalizeError(error) {
  const message = error?.stderr || error?.message || String(error);
  if (/private video/i.test(message)) return 'Este vídeo é privado.';
  if (/video unavailable/i.test(message)) return 'O vídeo não está disponível.';
  if (/Sign in to confirm/i.test(message)) return 'O YouTube exige autenticação para este vídeo.';
  if (/No space left on device/i.test(message)) return 'Não há espaço livre suficiente no disco.';
  if (/No module named yt_dlp|not recognized|ENOENT/i.test(message)) return 'O mecanismo yt-dlp não foi encontrado. Execute: python -m pip install yt-dlp';
  return message.split('\n').find((line) => /ERROR:/i.test(line))?.replace(/^.*ERROR:\s*/i, '')
    || message.split('\n').find(Boolean) || 'Não foi possível processar o vídeo.';
}

function runYtDlp(args) {
  return new Promise((resolve, reject) => {
    const subprocess = spawn('python', ['-m', 'yt_dlp', ...args], {
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    });
    let stdout = '';
    let stderr = '';
    subprocess.stdout.on('data', (chunk) => { stdout += chunk.toString('utf8'); });
    subprocess.stderr.on('data', (chunk) => { stderr += chunk.toString('utf8'); });
    subprocess.on('error', (error) => reject(Object.assign(error, { stderr })));
    subprocess.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else reject(Object.assign(new Error(stderr || `yt-dlp encerrou com código ${code}.`), { stderr, code }));
    });
  });
}

async function getVideoInfo(url) {
  if (!isSupportedUrl(url)) throw new Error('Informe uma URL válida do YouTube.');
  try {
    const { stdout } = await runYtDlp(['--dump-single-json', '--no-warnings', '--no-playlist', '--skip-download', url]);
    const info = JSON.parse(stdout);
    const resolutionMap = new Map();
    for (const format of info.formats || []) {
      if (!format.vcodec || format.vcodec === 'none' || !format.height || !format.width) continue;
      const labelHeight = Math.min(Number(format.width), Number(format.height));
      const downloadHeight = Number(format.height);
      resolutionMap.set(labelHeight, Math.max(resolutionMap.get(labelHeight) || 0, downloadHeight));
    }
    const qualities = [...resolutionMap.entries()]
      .sort(([a], [b]) => a - b)
      .map(([labelHeight, downloadHeight]) => ({ value: downloadHeight, label: `${labelHeight}p`, height: labelHeight }));
    return {
      title: info.title || 'Vídeo sem título',
      channel: info.channel || info.uploader || 'Canal desconhecido',
      thumbnail: info.thumbnail || '',
      duration: Number(info.duration) || 0,
      qualities
    };
  } catch (error) { throw new Error(normalizeError(error)); }
}

function startDownload({ url, folder, quality, format = 'mp4' }, onProgress) {
  if (!isSupportedUrl(url)) throw new Error('URL do YouTube inválida.');
  if (!folder || !path.isAbsolute(folder) || !fs.existsSync(folder)) throw new Error('Selecione uma pasta de destino válida.');
  if (activeProcess) throw new Error('Já existe um download em andamento.');
  if (!['mp3', 'mp4'].includes(format)) throw new Error('Selecione um formato válido.');
  const numericQuality = Number(quality);
  if (format === 'mp4' && (!Number.isInteger(numericQuality) || numericQuality < 144 || numericQuality > 4320)) {
    throw new Error('Selecione uma qualidade de vídeo válida.');
  }
  if (format === 'mp3' && ![128, 192, 256, 320].includes(numericQuality)) {
    throw new Error('Selecione uma qualidade de áudio válida.');
  }

  return new Promise((resolve, reject) => {
    const output = path.join(folder, '%(title).180B [%(id)s].%(ext)s');
    const args = format === 'mp3'
      ? ['--format', 'bestaudio/best', '--extract-audio', '--audio-format', 'mp3',
        '--audio-quality', `${numericQuality}K`, '--embed-thumbnail', '--add-metadata']
      : ['--format', `bestvideo[height<=${numericQuality}]+bestaudio/best[height<=${numericQuality}]`,
        '--merge-output-format', 'mp4'];
    args.push('--output', output, '--ffmpeg-location', ffmpegPath,
      '--no-playlist', '--newline', '--progress', '--no-warnings', url);
    const subprocess = spawn('python', ['-m', 'yt_dlp', ...args], {
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    });
    activeProcess = subprocess;
    let errorOutput = '';
    let lastDestination = '';

    const handleData = (chunk) => {
      const text = chunk.toString('utf8');
      const progressMatches = [...text.matchAll(/\[download\]\s+([\d.]+)%.*?at\s+([^\s]+).*?ETA\s+([^\s]+)/g)];
      const destinationMatch = text.match(/\[(?:download|Merger)\] (?:Destination:|Merging formats into)\s+"?([^"\r\n]+)"?/);
      if (destinationMatch) lastDestination = destinationMatch[1];
      for (const match of progressMatches) onProgress({ percent: Number(match[1]), speed: match[2], eta: match[3] });
      if (/\[(?:Merger|ExtractAudio|Metadata|EmbedThumbnail)\]/.test(text)) {
        onProgress({ percent: 99, status: `Finalizando o ${format.toUpperCase()}…` });
      }
    };

    subprocess.stdout.on('data', handleData);
    subprocess.stderr.on('data', (chunk) => { errorOutput += chunk.toString('utf8'); handleData(chunk); });
    subprocess.on('error', (error) => { activeProcess = null; reject(new Error(normalizeError(error))); });
    subprocess.on('close', (code) => {
      activeProcess = null;
      if (code === 0) {
        onProgress({ percent: 100, status: `${format.toUpperCase()} concluído` });
        resolve({ folder, file: lastDestination, format });
      } else if (code === null) reject(new Error('Download cancelado.'));
      else reject(new Error(normalizeError({ stderr: errorOutput })));
    });
  });
}

function cancelDownload() {
  if (!activeProcess) return false;
  activeProcess.kill();
  activeProcess = null;
  return true;
}

module.exports = { getVideoInfo, startDownload, cancelDownload };
