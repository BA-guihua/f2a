const MAX_IMAGE_DIM = 1600;
const SCAN_INTERVAL_MS = 120;

function createBarcodeDetector() {
  if (typeof window.BarcodeDetector !== 'function') {
    return null;
  }
  try {
    return new window.BarcodeDetector({ formats: ['qr_code'] });
  } catch {
    try {
      return new window.BarcodeDetector();
    } catch {
      return null;
    }
  }
}

async function decodeFromCanvas(canvas, ctx, detector) {
  if (detector) {
    try {
      const codes = await detector.detect(canvas);
      const found = codes?.find((c) => c.rawValue && c.rawValue.trim());
      if (found) {
        return found.rawValue.trim();
      }
    } catch {
      // Fallback to jsQR
    }
  }

  if (typeof window.jsQR === 'function') {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const result = window.jsQR(imgData.data, imgData.width, imgData.height, {
      inversionAttempts: 'attemptBoth',
    });
    if (result?.data) {
      return result.data.trim();
    }
  }
  return null;
}

export function createScanner() {
  let stream = null;
  let timerId = null;
  let activeVideo = null;
  let scanning = false;
  let busy = false;
  const detector = createBarcodeDetector();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  function stopCamera() {
    scanning = false;
    busy = false;
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      stream = null;
    }
    if (activeVideo) {
      activeVideo.pause();
      activeVideo.srcObject = null;
      activeVideo = null;
    }
  }

  async function startCamera(videoEl, { onResult, onError } = {}) {
    stopCamera();

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      const msg = window.isSecureContext
        ? '当前浏览器不支持调用摄像头，请点击下方「从相册 / 拍照识别二维码」。'
        : '当前为非 HTTPS 地址，浏览器限制实时调用摄像头。请直接点击下方「拍照 / 相册识别二维码」，或部署到 HTTPS（如 GitHub Pages / Vercel）后体验实时扫码。';
      onError?.(msg);
      return false;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
    } catch (err) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        onError?.('摄像头权限被拒绝，请在浏览器设置中允许访问，或改用「从相册 / 拍照识别二维码」。');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        onError?.('未检测到可用摄像头，请改用「从相册 / 拍照识别二维码」。');
      } else {
        onError?.(`无法开启摄像头（${err?.message || '未知错误'}），可改用「从相册 / 拍照识别二维码」。`);
      }
      return false;
    }

    activeVideo = videoEl;
    videoEl.srcObject = stream;
    videoEl.setAttribute('playsinline', 'true');
    videoEl.muted = true;

    try {
      await videoEl.play();
    } catch (err) {
      stopCamera();
      onError?.(`无法播放摄像头画面（${err?.message || '未知错误'}）。`);
      return false;
    }

    scanning = true;

    const tick = async () => {
      if (!scanning || !activeVideo) return;
      if (!busy && activeVideo.readyState >= 2 && activeVideo.videoWidth > 0) {
        busy = true;
        try {
          const vw = activeVideo.videoWidth;
          const vh = activeVideo.videoHeight;
          const scale = Math.min(1, 960 / Math.max(vw, vh));
          canvas.width = Math.max(1, Math.round(vw * scale));
          canvas.height = Math.max(1, Math.round(vh * scale));
          ctx.drawImage(activeVideo, 0, 0, canvas.width, canvas.height);

          const raw = await decodeFromCanvas(canvas, ctx, detector);
          if (raw && scanning) {
            stopCamera();
            onResult?.(raw);
            return;
          }
        } catch {
          // Keep scanning next frame
        } finally {
          busy = false;
        }
      }
      if (scanning) {
        timerId = window.setTimeout(tick, SCAN_INTERVAL_MS);
      }
    };

    tick();
    return true;
  }

  async function scanImageFile(file) {
    if (!file) {
      throw new Error('未选择图片文件');
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('无法读取该图片，请换一张二维码截图或照片'));
        image.src = url;
      });

      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(iw, ih));
      const w = Math.max(1, Math.round(iw * scale));
      const h = Math.max(1, Math.round(ih * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const result = await decodeFromCanvas(canvas, ctx, detector);
      if (!result) {
        throw new Error('未在图片中识别到清晰的二维码，请尽量截取完整二维码区域重试');
      }
      return result;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return {
    startCamera,
    stopCamera,
    scanImageFile,
    hasNativeDetector: Boolean(detector),
  };
}
