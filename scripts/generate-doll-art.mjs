/**
 * Draw the DH-040 starter doll and wardrobe as aligned 768 x 1024 PNG layers.
 * Cloth is light greyscale so a dye multiply keeps the shading. Outlines stay dark.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { chromium } from '@playwright/test'

const WIDTH = 768
const HEIGHT = 1024
const OUTLINE = '#6e5340'

const pieces = {
  hair: ['hair-bob', 'hair-ponytail', 'hair-bun'],
  top: ['top-shirt', 'top-vest', 'top-sweater'],
  dress: ['dress-flare', 'dress-straight', 'dress-full'],
  shoes: ['shoes-flats', 'shoes-boots', 'shoes-sneakers'],
  accessory: ['accessory-bow', 'accessory-flower', 'accessory-band'],
}

function drawSource() {
  return `
    const W = ${WIDTH};
    const H = ${HEIGHT};
    const OUTLINE = '${OUTLINE}';

    function canvas() {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      return c;
    }

    function shade(ctx, x, y, w, h, light, dark) {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, light);
      g.addColorStop(1, dark);
      return g;
    }

    function strokeFill(ctx, fill) {
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    function body(ctx, sit) {
      const hip = sit ? 744 : 0;
      const headY = sit ? 430 : 378;
      const shoulder = sit ? 560 : 476;
      const foot = 1008;
      ctx.beginPath();
      ctx.ellipse(384, headY, 108, 118, 0, 0, Math.PI * 2);
      strokeFill(ctx, shade(ctx, 280, headY - 110, 200, 230, '#f4f4f4', '#d8d8d8'));
      ctx.beginPath();
      ctx.moveTo(300, shoulder);
      ctx.quadraticCurveTo(384, shoulder - 18, 468, shoulder);
      ctx.lineTo(sit ? 500 : 455, sit ? hip : 760);
      ctx.quadraticCurveTo(384, sit ? hip + 36 : 790, sit ? 268 : 313, sit ? hip : 760);
      ctx.closePath();
      strokeFill(ctx, shade(ctx, 300, shoulder, 170, 280, '#f2f2f2', '#dcdcdc'));
      // arms
      ctx.beginPath();
      ctx.roundRect(248, shoulder + 16, 46, sit ? 150 : 210, 22);
      strokeFill(ctx, '#e6e6e6');
      ctx.beginPath();
      ctx.roundRect(474, shoulder + 16, 46, sit ? 150 : 210, 22);
      strokeFill(ctx, '#e4e4e4');
      // legs
      if (sit) {
        ctx.beginPath();
        ctx.roundRect(318, hip - 8, 52, foot - hip, 22);
        strokeFill(ctx, '#e8e8e8');
        ctx.beginPath();
        ctx.roundRect(398, hip - 8, 52, foot - hip, 22);
        strokeFill(ctx, '#e2e2e2');
      } else {
        ctx.beginPath();
        ctx.roundRect(330, 748, 48, 250, 22);
        strokeFill(ctx, '#e8e8e8');
        ctx.beginPath();
        ctx.roundRect(390, 748, 48, 250, 22);
        strokeFill(ctx, '#e2e2e2');
      }
    }

    function face(ctx, sit) {
      const headY = sit ? 430 : 378;
      ctx.fillStyle = '#3f3a34';
      ctx.beginPath();
      ctx.ellipse(352, headY + 8, 10, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(416, headY + 8, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(355, headY + 4, 3.5, 0, Math.PI * 2);
      ctx.arc(419, headY + 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6e5340';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(384, headY + 28, 22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = 'rgba(196, 92, 120, 0.28)';
      ctx.beginPath();
      ctx.ellipse(332, headY + 36, 16, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(436, headY + 36, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function hair(ctx, id, sit) {
      const headY = sit ? 430 : 378;
      const top = sit ? 258 : 240;
      ctx.beginPath();
      if (id === 'hair-bob') {
        ctx.moveTo(268, headY + 20);
        ctx.quadraticCurveTo(250, top + 40, 384, top);
        ctx.quadraticCurveTo(530, top + 50, 500, headY + 70);
        ctx.quadraticCurveTo(470, headY + 10, 430, headY - 40);
        ctx.quadraticCurveTo(384, headY - 70, 338, headY - 40);
        ctx.quadraticCurveTo(292, headY + 8, 268, headY + 20);
      } else if (id === 'hair-ponytail') {
        ctx.moveTo(276, headY + 10);
        ctx.quadraticCurveTo(258, top + 36, 384, top);
        ctx.quadraticCurveTo(520, top + 40, 492, headY + 8);
        ctx.quadraticCurveTo(450, headY - 50, 384, headY - 62);
        ctx.quadraticCurveTo(318, headY - 48, 276, headY + 10);
        ctx.moveTo(470, headY - 10);
        ctx.quadraticCurveTo(560, headY + 40, 548, headY + 150);
        ctx.quadraticCurveTo(530, headY + 190, 500, headY + 150);
        ctx.quadraticCurveTo(512, headY + 40, 456, headY + 8);
      } else {
        ctx.moveTo(278, headY + 8);
        ctx.quadraticCurveTo(262, top + 50, 384, top + 28);
        ctx.quadraticCurveTo(506, top + 50, 490, headY + 8);
        ctx.quadraticCurveTo(450, headY - 46, 384, headY - 58);
        ctx.quadraticCurveTo(318, headY - 46, 278, headY + 8);
        ctx.moveTo(384, top + 36);
        ctx.ellipse(384, top + 8, 46, 40, 0, 0, Math.PI * 2);
      }
      strokeFill(ctx, shade(ctx, 270, top, 230, 220, '#f5f5f5', '#d8d8d8'));
    }

    function drawTop(ctx, id, sit) {
      const shoulder = sit ? 548 : 468;
      const hem = sit ? 700 : 640;
      ctx.beginPath();
      if (id === 'top-vest') {
        ctx.moveTo(318, shoulder);
        ctx.lineTo(450, shoulder);
        ctx.lineTo(462, hem);
        ctx.lineTo(306, hem);
        ctx.closePath();
      } else if (id === 'top-sweater') {
        ctx.roundRect(292, shoulder, 184, hem - shoulder + 16, 28);
      } else {
        ctx.moveTo(300, shoulder + 8);
        ctx.lineTo(468, shoulder + 8);
        ctx.lineTo(486, hem);
        ctx.lineTo(282, hem);
        ctx.closePath();
      }
      strokeFill(ctx, shade(ctx, 290, shoulder, 190, hem - shoulder, '#f5f5f5', '#dcdcdc'));
      if (id === 'top-shirt') {
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(384, shoulder + 16);
        ctx.lineTo(384, hem - 8);
        ctx.stroke();
      }
    }

    function dress(ctx, id, sit) {
      const waist = sit ? 640 : 588;
      const hem = sit ? 900 : 968;
      const hemW = id === 'dress-full' ? 250 : id === 'dress-straight' ? 150 : 200;
      ctx.beginPath();
      ctx.moveTo(330, waist - 70);
      ctx.lineTo(438, waist - 70);
      ctx.lineTo(438, waist);
      ctx.lineTo(384 + hemW, hem);
      ctx.lineTo(384 - hemW, hem);
      ctx.lineTo(330, waist);
      ctx.closePath();
      strokeFill(ctx, shade(ctx, 384 - hemW, waist - 70, hemW * 2, hem - waist + 70, '#f4f4f4', '#d8d8d8'));
      ctx.strokeStyle = 'rgba(110, 83, 64, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(340, 902);
      ctx.lineTo(428, 902);
      ctx.stroke();
    }

    function shoes(ctx, id, sit) {
      const y = 1006;
      const h = id === 'shoes-boots' ? 78 : 48;
      const w = id === 'shoes-sneakers' ? 86 : 76;
      for (const x of [300, 392]) {
        ctx.beginPath();
        ctx.roundRect(x, y - h, w, h, 16);
        strokeFill(ctx, shade(ctx, x, y - 20, w, h, '#f0f0f0', '#d8d8d8'));
      }
    }

    function accessory(ctx, id, sit) {
      const headY = sit ? 430 : 378;
      const x = 268;
      const y = headY - 70;
      ctx.beginPath();
      if (id === 'accessory-flower') {
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          ctx.moveTo(x + Math.cos(a) * 16 + 10, y + Math.sin(a) * 16);
          ctx.ellipse(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 16, 16, 0, 0, Math.PI * 2);
        }
      } else if (id === 'accessory-band') {
        ctx.ellipse(384, headY - 78, 118, 28, 0, Math.PI, Math.PI * 2);
      } else {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x - 42, y - 32, x - 12, y + 12);
        ctx.quadraticCurveTo(x - 40, y + 40, x, y);
        ctx.quadraticCurveTo(x + 42, y - 32, x + 12, y + 12);
        ctx.quadraticCurveTo(x + 40, y + 40, x, y);
      }
      strokeFill(ctx, shade(ctx, x - 30, y - 30, 70, 70, '#f5f5f5', '#dcdcdc'));
    }

    window.drawLayer = (kind, id, sit) => {
      const c = canvas();
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, W, H);
      if (kind === 'body') body(ctx, sit);
      else if (kind === 'face') face(ctx, sit);
      else if (kind === 'hair') hair(ctx, id, sit);
      else if (kind === 'top') drawTop(ctx, id, sit);
      else if (kind === 'dress') dress(ctx, id, sit);
      else if (kind === 'shoes') shoes(ctx, id, sit);
      else accessory(ctx, id, sit);
      return c.toDataURL('image/png');
    };
  `
}

async function main() {
  const browser = await chromium.launch()
  const page = await browser.newPage()
  await page.setContent('<html><body></body></html>')
  await page.addScriptTag({ content: drawSource() })
  const ready = await page.evaluate(() => typeof window.drawLayer)
  if (ready !== 'function') {
    throw new Error(`doll draw script did not load: ${ready}`)
  }

  const jobs = []
  for (const sit of [false, true]) {
    const root = sit ? 'public/assets/doll/sit' : 'public/assets/doll'
    jobs.push({ kind: 'body', id: null, sit, path: join(root, 'body.png') })
    jobs.push({ kind: 'face', id: null, sit, path: join(root, 'face.png') })
    for (const [slot, ids] of Object.entries(pieces)) {
      for (const id of ids) {
        jobs.push({ kind: slot, id, sit, path: join(root, slot, `${id}.png`) })
      }
    }
  }

  for (const job of jobs) {
    const dataUrl = await page.evaluate(
      ({ kind, id, sit }) => window.drawLayer(kind, id, sit),
      { kind: job.kind, id: job.id, sit: job.sit },
    )
    const base64 = dataUrl.split(',')[1]
    await mkdir(dirname(job.path), { recursive: true })
    await writeFile(job.path, Buffer.from(base64, 'base64'))
  }

  await browser.close()
  console.log(`wrote ${jobs.length} doll layers`)
}

await main()
