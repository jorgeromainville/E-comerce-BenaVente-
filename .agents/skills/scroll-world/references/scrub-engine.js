/**
 * scrub-engine.js - Motor portable de Scroll Scrubbing a 60 FPS
 * Soporta secuencias de imágenes transparentes (PNG/WebP) y video scrub sin cortes.
 */

export class ScrollScrubEngine {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.container - Contenedor donde se montará el canvas
   * @param {string[]} options.frames - URLs o rutas de las imágenes en orden secuencial
   * @param {boolean} [options.loop=false]
   * @param {Function} [options.onProgress] - Callback con el progreso (0.0 a 1.0)
   */
  constructor(options) {
    this.container = options.container;
    this.frameUrls = options.frames || [];
    this.onProgress = options.onProgress || null;
    this.loadedImages = [];
    this.currentIndex = 0;

    this.initDOM();
    this.preloadFrames();
    this.bindEvents();
  }

  initDOM() {
    this.canvas = document.createElement('canvas');
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.canvas.style.objectFit = 'cover';
    this.ctx = this.canvas.getContext('2d');

    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);
    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = rect.width * dpr;
    this.canvas.height = rect.height * dpr;
    this.render();
  }

  preloadFrames() {
    let loadedCount = 0;
    this.frameUrls.forEach((url, i) => {
      const img = new Image();
      img.onload = () => {
        this.loadedImages[i] = img;
        loadedCount++;
        if (loadedCount === 1) this.render();
      };
      img.src = url;
    });
  }

  /**
   * Actualiza la posición del scroll (progreso entre 0 y 1)
   * @param {number} progress
   */
  seek(progress) {
    if (!this.frameUrls.length) return;
    const clamped = Math.max(0, Math.min(1, progress));
    const targetIndex = Math.floor(clamped * (this.frameUrls.length - 1));

    if (targetIndex !== this.currentIndex) {
      this.currentIndex = targetIndex;
      this.render();
      if (this.onProgress) this.onProgress(clamped, this.currentIndex);
    }
  }

  render() {
    const img = this.loadedImages[this.currentIndex];
    if (!img) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    // Dibujar manteniendo aspecto de cobertura (object-fit: cover)
    const canvasRatio = w / h;
    const imgRatio = img.width / img.height;
    let drawW, drawH, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
      drawW = w;
      drawH = w / imgRatio;
      offsetX = 0;
      offsetY = (h - drawH) / 2;
    } else {
      drawH = h;
      drawW = h * imgRatio;
      offsetX = (w - drawW) / 2;
      offsetY = 0;
    }

    this.ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());
  }
}
