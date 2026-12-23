import { toast } from 'sonner';
import { texts } from '@/texts';
import { imageAddress } from '@/lib/image-address';

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  // The browser reads the name and the data after the click has returned.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function svgToPng(svg: SVGSVGElement): Promise<Blob> {
  const box = svg.viewBox?.baseVal;
  const width = Math.ceil(box?.width || svg.getBoundingClientRect().width || 800);
  const height = Math.ceil(box?.height || svg.getBoundingClientRect().height || 400);
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  const xml = new XMLSerializer().serializeToString(clone);
  // A data address, because the browser refuses to export a canvas drawn from a blob that holds HTML labels.
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  const scale = 2;
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error(texts.drawing.noImage));
        return;
      }
      context.fillStyle = svg.parentElement?.dataset.paper || '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error(texts.drawing.noImage));
      }, 'image/png');
    };
    image.onerror = () => reject(new Error(texts.drawing.unreadable));
    image.src = url;
  });
}

export async function copyDrawing(svg: SVGSVGElement | null | undefined, stem: string) {
  if (!svg) {
    toast.warning(texts.drawing.nothingToCopy);
    return;
  }
  const image = svgToPng(svg);
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
    toast.success(texts.drawing.copied);
  } catch {
    try {
      saveBlob(await image, `${stem}.png`);
      toast.info(texts.drawing.copiedAsFile);
    } catch {
      toast.error(texts.drawing.copyFailed);
    }
  }
}

export async function downloadPng(svg: SVGSVGElement | null | undefined, stem: string) {
  if (!svg) {
    toast.warning(texts.drawing.nothingToSave);
    return;
  }
  try {
    saveBlob(await svgToPng(svg), `${stem}.png`);
    toast.success(texts.drawing.pngSaved);
  } catch {
    toast.error(texts.drawing.pngFailed);
  }
}

export function downloadSvg(svg: SVGSVGElement | null | undefined, stem: string) {
  if (!svg) {
    toast.warning(texts.drawing.nothingToSave);
    return;
  }
  saveBlob(new Blob([svg.outerHTML], { type: 'image/svg+xml' }), `${stem}.svg`);
  toast.success(texts.drawing.svgSaved);
}

/** Copies the address of the diagram as an SVG that the API draws, for a page or a README. */
export async function copyAddress(code: string) {
  if (!code.trim()) {
    toast.warning(texts.drawing.nothingToCopy);
    return;
  }
  const address = await imageAddress({ code, format: 'svg' });
  // Asked for once here, so that the first reader finds the picture ready.
  const answer = await fetch(address).catch(() => undefined);
  if (!answer?.ok || !answer.headers.get('content-type')?.startsWith('image/')) {
    toast.error(texts.drawing.noAddress);
    return;
  }
  try {
    await navigator.clipboard.writeText(address);
    toast.success(texts.drawing.addressCopied);
  } catch {
    toast.error(texts.drawing.addressFailed);
  }
}
