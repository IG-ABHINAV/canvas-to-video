#!/usr/bin/env node
/**
 * canvas-to-video CLI
 * Usage: node render.js --input ./example/animation.html --output out.mp4 --duration 10 --fps 30
 */

const puppeteer  = require('puppeteer');
const { execSync, spawn } = require('child_process');
const path       = require('path');
const fs         = require('fs');
const yargs      = require('yargs/yargs');
const { hideBin } = require('yargs/helpers');

const argv = yargs(hideBin(process.argv))
  .option('input',    { alias: 'i', type: 'string',  demandOption: true, describe: 'Path to HTML file or URL' })
  .option('output',   { alias: 'o', type: 'string',  default: 'output.mp4', describe: 'Output video path' })
  .option('duration', { alias: 'd', type: 'number',  default: 10,   describe: 'Duration in seconds' })
  .option('fps',      { alias: 'f', type: 'number',  default: 30,   describe: 'Frames per second' })
  .option('width',    { alias: 'W', type: 'number',  default: 1280, describe: 'Viewport width' })
  .option('height',   { alias: 'H', type: 'number',  default: 720,  describe: 'Viewport height' })
  .help()
  .argv;

// Check FFmpeg
try {
  execSync('ffmpeg -version', { stdio: 'ignore' });
} catch {
  console.error('❌ FFmpeg not found. Install it first: https://ffmpeg.org/download.html');
  process.exit(1);
}

// Resolve input to a URL
function resolveInput(input) {
  if (input.startsWith('http://') || input.startsWith('https://')) return input;
  const abs = path.resolve(input);
  if (!fs.existsSync(abs)) {
    console.error(`❌ File not found: ${abs}`);
    process.exit(1);
  }
  return `file://${abs}`;
}

async function render() {
  const url        = resolveInput(argv.input);
  const fps        = argv.fps;
  const duration   = argv.duration;
  const totalFrames = fps * duration;
  const frameDelay  = 1000 / fps;
  const output     = argv.output;

  console.log(`🎬 Rendering: ${url}`);
  console.log(`   Output: ${output} | ${duration}s @ ${fps}fps (${totalFrames} frames)`);
  console.log(`   Viewport: ${argv.width}x${argv.height}`);

  // ── Launch Puppeteer ──
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: argv.width, height: argv.height });
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
  console.log('✅ Page loaded');

  // ── Launch FFmpeg ──
  const ffmpegArgs = [
    '-y',
    '-f', 'image2pipe',
    '-framerate', String(fps),
    '-i', 'pipe:0',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    output
  ];

  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
  ffmpeg.stderr.on('data', d => process.stderr.write(d));

  // ── Capture frames ──
  const startCapture = Date.now();
  for (let i = 0; i < totalFrames; i++) {
    const frameStart = Date.now();

    const buf = await page.screenshot({ type: 'png', omitBackground: false });
    ffmpeg.stdin.write(buf);

    const elapsed = Date.now() - frameStart;
    const wait    = Math.max(0, frameDelay - elapsed);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));

    if (i % fps === 0) {
      const done = Math.round((i / totalFrames) * 100);
      process.stdout.write(`\r   Progress: ${done}% (${i}/${totalFrames} frames)`);
    }
  }

  ffmpeg.stdin.end();
  process.stdout.write('\n');

  // ── Wait for FFmpeg to finish ──
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}`));
    });
  });

  await browser.close();

  const totalTime = ((Date.now() - startCapture) / 1000).toFixed(1);
  const size      = (fs.statSync(output).size / 1024 / 1024).toFixed(2);
  console.log(`\n✅ Done in ${totalTime}s — ${output} (${size} MB)`);
}

render().catch(err => {
  console.error('❌ Render failed:', err.message);
  process.exit(1);
});
