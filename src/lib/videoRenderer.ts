export interface RenderVideoInput {
  title: string;
  styleId: string;
  shots: string[];
  frames?: string[];
  aspectRatio: '16:9' | '9:16' | '1:1';
  durationSec?: number;
  onProgress?: (pct: number) => void;
}

const STYLE_THEMES: Record<
  string,
  { skyTop: string; skyMid: string; sunColor: string; duneNear: string; accent: string }
> = {
  cinematic: {
    skyTop: '#090d16',
    skyMid: '#7c2d12',
    sunColor: '#fb923c',
    duneNear: '#18181b',
    accent: '#8b5cf6',
  },
  cyberpunk: {
    skyTop: '#060918',
    skyMid: '#0e7490',
    sunColor: '#22d3ee',
    duneNear: '#09090b',
    accent: '#06b6d4',
  },
  anime: {
    skyTop: '#1e1b4b',
    skyMid: '#be185d',
    sunColor: '#fda4af',
    duneNear: '#171717',
    accent: '#f43f5e',
  },
  unreal: {
    skyTop: '#111827',
    skyMid: '#92400e',
    sunColor: '#fbbf24',
    duneNear: '#0c0a09',
    accent: '#f59e0b',
  },
};

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 10000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawKineticImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number,
  t: number,
  zoomIn: boolean
) {
  const scale = zoomIn ? 1 + t * 0.14 : 1.14 - t * 0.14;
  const imgRatio = img.width / img.height;
  const canvasRatio = cw / ch;

  let drawW = cw;
  let drawH = ch;
  if (imgRatio > canvasRatio) {
    drawW = ch * imgRatio;
  } else {
    drawH = cw / imgRatio;
  }

  drawW *= scale;
  drawH *= scale;

  const panX = (zoomIn ? -1 : 1) * t * 28;
  const x = (cw - drawW) / 2 + panX;
  const y = (ch - drawH) / 2;

  ctx.drawImage(img, x, y, drawW, drawH);
}

function drawProceduralScene(
  ctx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  shotIdx: number,
  localT: number,
  overallT: number,
  styleId: string
) {
  const theme = STYLE_THEMES[styleId] || STYLE_THEMES.cinematic;

  // Base gradient varies per shot
  const bg = ctx.createLinearGradient(0, 0, cw, ch);
  if (shotIdx === 0) {
    bg.addColorStop(0, theme.skyTop);
    bg.addColorStop(0.6, theme.skyMid);
    bg.addColorStop(1, theme.sunColor);
  } else if (shotIdx === 1) {
    bg.addColorStop(0, '#09090b');
    bg.addColorStop(0.55, theme.skyTop);
    bg.addColorStop(1, theme.accent);
  } else {
    bg.addColorStop(0, '#030712');
    bg.addColorStop(0.6, '#1e1b4b');
    bg.addColorStop(1, theme.skyMid);
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  if (shotIdx === 0) {
    // SHOT 01: Rising orb + smooth hills + floating embers
    const cx = cw * (0.25 + localT * 0.5);
    const cy = ch * (0.42 - localT * 0.08);
    const r = Math.min(cw, ch) * 0.11;

    const glow = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 3);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, theme.sunColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.duneNear;
    ctx.beginPath();
    ctx.moveTo(0, ch);
    for (let x = 0; x <= cw + 30; x += 30) {
      const y = ch * 0.65 + Math.sin(x * 0.006 + overallT * 8) * (ch * 0.05);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(cw, ch);
    ctx.closePath();
    ctx.fill();
  } else if (shotIdx === 1) {
    // SHOT 02: Dynamic city skyline silhouettes + neon horizon line
    const baseY = ch * 0.68;
    const buildingW = Math.max(36, Math.round(cw / 18));
    const shift = Math.round(localT * buildingW * 3);

    for (let i = -2; i < Math.ceil(cw / buildingW) + 3; i++) {
      const bx = i * buildingW - shift;
      const bh = ch * (0.12 + (((Math.abs(i) * 37) % 10) / 10) * 0.24);
      ctx.fillStyle = i % 2 === 0 ? '#09090b' : '#18181b';
      ctx.fillRect(bx, baseY - bh, buildingW - 4, bh + ch * 0.35);

      // Lit windows
      ctx.fillStyle = theme.sunColor;
      for (let wy = baseY - bh + 12; wy < baseY - 10; wy += 18) {
        if ((i + Math.floor(wy)) % 3 === 0) {
          ctx.fillRect(bx + 8, wy, 6, 8);
        }
      }
    }

    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.lineTo(cw, baseY);
    ctx.stroke();
  } else {
    // SHOT 03: Starfield + sweeping spotlight cones
    for (let i = 0; i < 45; i++) {
      const sx = (((i * 173 + 29) % 100) / 100) * cw;
      const sy = (((i * 89 + 17) % 70) / 100) * ch;
      const alpha = 0.3 + 0.7 * Math.abs(Math.sin(overallT * Math.PI * 6 + i));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0 ? 2.2 : 1.2), 0, Math.PI * 2);
      ctx.fill();
    }

    const beamX = cw * (0.3 + Math.sin(localT * Math.PI) * 0.4);
    const cone = ctx.createLinearGradient(beamX, 0, beamX, ch * 0.75);
    cone.addColorStop(0, theme.sunColor);
    cone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(beamX - 24, 0);
    ctx.lineTo(beamX + 24, 0);
    ctx.lineTo(beamX + cw * 0.18, ch * 0.75);
    ctx.lineTo(beamX - cw * 0.18, ch * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export async function renderStoryboardToVideo({
  title,
  styleId,
  shots,
  frames = [],
  aspectRatio,
  durationSec = 6,
  onProgress,
}: RenderVideoInput): Promise<string> {
  const dims =
    {
      '16:9': { width: 1280, height: 720 },
      '9:16': { width: 720, height: 1280 },
      '1:1': { width: 960, height: 960 },
    }[aspectRatio] || { width: 1280, height: 720 };

  const theme = STYLE_THEMES[styleId] || STYLE_THEMES.cinematic;
  const safeShots = shots.length > 0 ? shots : [title];

  const loadedImages = await Promise.all(frames.map((src) => loadImageSafe(src)));

  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  const stream = canvas.captureStream(30);
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<string>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('MediaRecorder encoding failed.'));
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      resolve(URL.createObjectURL(blob));
    };

    recorder.start();

    const fps = 30;
    const totalFrames = durationSec * fps;
    let frame = 0;

    const timer = window.setInterval(() => {
      if (frame >= totalFrames) {
        window.clearInterval(timer);
        recorder.stop();
        onProgress?.(100);
        return;
      }

      const overallT = frame / totalFrames;
      const shotFloat = overallT * safeShots.length;
      const idx = Math.min(Math.floor(shotFloat), safeShots.length - 1);
      const localT = shotFloat - idx;

      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const currentImg = loadedImages[idx];
      const nextImg = loadedImages[idx + 1];

      if (currentImg) {
        drawKineticImage(ctx, currentImg, canvas.width, canvas.height, localT, idx % 2 === 0);

        if (localT > 0.78 && nextImg) {
          const alpha = (localT - 0.78) / 0.22;
          ctx.save();
          ctx.globalAlpha = alpha;
          drawKineticImage(ctx, nextImg, canvas.width, canvas.height, 0, (idx + 1) % 2 === 0);
          ctx.restore();
        }
      } else {
        drawProceduralScene(ctx, canvas.width, canvas.height, idx, localT, overallT, styleId);
      }

      // Bottom dark gradient for readable caption
      const barH = Math.round(canvas.height * 0.24);
      const captionGrad = ctx.createLinearGradient(0, canvas.height - barH, 0, canvas.height);
      captionGrad.addColorStop(0, 'rgba(0,0,0,0)');
      captionGrad.addColorStop(1, 'rgba(0,0,0,0.85)');
      ctx.fillStyle = captionGrad;
      ctx.fillRect(0, canvas.height - barH, canvas.width, barH);

      const pad = Math.round(canvas.width * 0.04);
      ctx.fillStyle = theme.accent;
      ctx.font = `700 ${Math.round(canvas.width * 0.015)}px monospace`;
      ctx.fillText(`SHOT 0${idx + 1}  •  ${title.toUpperCase()}`, pad, canvas.height - 46);

      ctx.fillStyle = '#f4f4f5';
      ctx.font = `500 ${Math.round(canvas.width * 0.019)}px sans-serif`;
      const caption =
        safeShots[idx].length > 95 ? `${safeShots[idx].slice(0, 92)}...` : safeShots[idx];
      ctx.fillText(caption, pad, canvas.height - 20);

      // Thin progress bar
      ctx.fillStyle = theme.accent;
      ctx.fillRect(0, canvas.height - 5, canvas.width * overallT, 5);

      frame++;
      if (frame % 6 === 0) {
        onProgress?.(Math.round((frame / totalFrames) * 100));
      }
    }, 1000 / fps);
  });
}