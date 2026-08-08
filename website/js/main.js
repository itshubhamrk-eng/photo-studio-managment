/* ============================================================
   PK Clicks – Main JavaScript
   ============================================================ */

'use strict';

// ============================================================
// NAVBAR – scroll behavior + mobile menu
// ============================================================
const navbar = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');

if (navbar) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 60) {
      navbar.classList.add('scrolled');
      navbar.classList.remove('transparent');
    } else {
      navbar.classList.remove('scrolled');
      if (navbar.classList.contains('transparent') === false && !navbar.hasAttribute('data-no-transparent')) {
        navbar.classList.add('transparent');
      }
    }
  });

  if (navbar.classList.contains('transparent')) {
    window.dispatchEvent(new Event('scroll'));
  }
}

function openMobile() {
  if (!mobileMenu) return;
  mobileMenu.style.display = 'flex';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    mobileMenu.classList.add('is-open');
  }));
  if (hamburger) hamburger.classList.add('active');
}

function closeMobile() {
  if (!mobileMenu) return;
  mobileMenu.classList.remove('is-open');
  if (hamburger) hamburger.classList.remove('active');
  setTimeout(() => {
    if (!mobileMenu.classList.contains('is-open')) mobileMenu.style.display = 'none';
  }, 400);
}

if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', openMobile);
}

// ============================================================
// HERO SLIDER
// ============================================================
const heroSlider = {
  slides: null,
  dots: null,
  current: 0,
  interval: null,

  init() {
    this.slides = document.querySelectorAll('.hero-slide');
    this.dots = document.querySelectorAll('.hero-dot');
    if (!this.slides.length) return;
    this.start();
  },

  start() {
    this.interval = setInterval(() => this.next(), 5000);
  },

  next() {
    this.go((this.current + 1) % this.slides.length);
  },

  go(index) {
    this.slides[this.current].classList.remove('active');
    if (this.dots[this.current]) this.dots[this.current].classList.remove('active');
    this.current = index;
    this.slides[this.current].classList.add('active');
    if (this.dots[this.current]) this.dots[this.current].classList.add('active');
  }
};

function goToSlide(index) {
  heroSlider.go(index);
  clearInterval(heroSlider.interval);
  heroSlider.start();
}

// ============================================================
// COUNTER ANIMATION (hero stats)
// ============================================================
function animateCounters(container) {
  const els = (container || document).querySelectorAll('[data-count]');
  els.forEach(el => {
    const target = parseInt(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    let start = 0;
    const duration = 1800;
    const step = target / (duration / 16);

    const timer = setInterval(() => {
      start = Math.min(start + step, target);
      el.textContent = prefix + Math.floor(start).toLocaleString('en-IN') + suffix;
      if (start >= target) {
        clearInterval(timer);
        el.textContent = prefix + target.toLocaleString('en-IN') + (target === 98 ? '%' : '+');
      }
    }, 16);
  });
}

// ============================================================
// SCROLL ANIMATIONS – Intersection Observer
// ============================================================
const observerOptions = {
  threshold: 0.12,
  rootMargin: '0px 0px -50px 0px'
};

const scrollObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      scrollObserver.unobserve(entry.target);

      // Trigger counter animation when hero stats enter view
      if (entry.target.classList.contains('hero-stats') || entry.target.id === 'heroStats') {
        animateCounters(entry.target);
      }
    }
  });
}, observerOptions);

function initScrollAnimations() {
  document.querySelectorAll('.animate-on-scroll, .stagger-children').forEach(el => {
    scrollObserver.observe(el);
  });
}

// ============================================================
// SEARCH
// ============================================================
function doSearch() {
  const city = document.getElementById('citySearch')?.value || '';
  const service = document.getElementById('serviceSearch')?.value || '';
  const budget = document.getElementById('budgetSearch')?.value || '';

  const params = new URLSearchParams();
  if (city) params.set('city', city);
  if (service) params.set('service', service);
  if (budget) params.set('budget', budget);

  window.location.href = 'photographers.html' + (params.toString() ? '?' + params.toString() : '');
}

// ============================================================
// CATEGORY FILTER
// ============================================================
function filterCategory(el, category) {
  document.querySelectorAll('.category-chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');

  if (category !== 'all') {
    showToast('Filtering by: ' + el.textContent.trim(), 'info');
  }
}

// ============================================================
// CITY TABS
// ============================================================
function switchCity(btn) {
  document.querySelectorAll('.city-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  const city = btn.textContent.trim();

  const grid = document.getElementById('cityPhotographers');
  if (grid) {
    grid.style.opacity = '0';
    grid.style.transform = 'translateY(10px)';
    setTimeout(() => {
      grid.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      grid.style.opacity = '1';
      grid.style.transform = 'translateY(0)';
    }, 300);
    showToast('Showing photographers in ' + city, 'info');
  }
}

// ============================================================
// WISHLIST
// ============================================================
let wishlistCount = 3;

function toggleWishlist(btn, event) {
  if (event) event.stopPropagation();

  const icon = btn.querySelector('i');
  if (!icon) return;

  const wasActive = btn.classList.contains('active');
  btn.classList.toggle('active');

  if (!wasActive) {
    icon.classList.replace('fa-regular', 'fa-solid');
    wishlistCount++;
    showToast('Added to Wishlist!', 'success');
  } else {
    icon.classList.replace('fa-solid', 'fa-regular');
    wishlistCount = Math.max(0, wishlistCount - 1);
    showToast('Removed from Wishlist', 'info');
  }

  // Update badge
  document.querySelectorAll('.badge-count').forEach(b => {
    b.textContent = wishlistCount;
  });
}

// ============================================================
// NEWSLETTER
// ============================================================
function subscribeNewsletter(event) {
  event.preventDefault();
  showToast('Subscribed! Thank you for joining PK Clicks. 💌', 'success');
  event.target.reset();
}

// ============================================================
// LIGHTBOX
// ============================================================
let currentLightboxImages = [];
let currentLightboxIndex = 0;

function openLightbox(src, index) {
  currentLightboxIndex = index || 0;
  const lightbox = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  if (!lightbox || !img) return;

  img.src = src;
  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const lightbox = document.getElementById('lightbox');
  if (lightbox) lightbox.classList.remove('open');
  document.body.style.overflow = '';
}

function lightboxPrev() {
  if (!currentLightboxImages.length) return;
  currentLightboxIndex = (currentLightboxIndex - 1 + currentLightboxImages.length) % currentLightboxImages.length;
  document.getElementById('lightboxImg').src = currentLightboxImages[currentLightboxIndex];
}

function lightboxNext() {
  if (!currentLightboxImages.length) return;
  currentLightboxIndex = (currentLightboxIndex + 1) % currentLightboxImages.length;
  document.getElementById('lightboxImg').src = currentLightboxImages[currentLightboxIndex];
}

// Close lightbox on overlay click
document.addEventListener('click', e => {
  const lightbox = document.getElementById('lightbox');
  if (lightbox && e.target === lightbox) closeLightbox();
});

// Keyboard navigation
document.addEventListener('keydown', e => {
  const lightbox = document.getElementById('lightbox');
  if (lightbox?.classList.contains('open')) {
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') lightboxPrev();
    if (e.key === 'ArrowRight') lightboxNext();
  }
});

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: 'fa-check-circle', error: 'fa-circle-xmark', info: 'fa-circle-info' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${icons[type] || icons.info}"></i>
    <span class="toast-msg">${message}</span>
    <span class="toast-close" onclick="this.parentElement.remove()"><i class="fa-solid fa-xmark"></i></span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    toast.style.transition = 'opacity 0.3s, transform 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ============================================================
// ALBUM / INSTAGRAM LIGHTBOX
// ============================================================
function initAlbumLightbox() {
  const albumItems = document.querySelectorAll('.album-item, .insta-item, .portfolio-item');
  const images = [];

  albumItems.forEach((item, index) => {
    const img = item.querySelector('img');
    if (img) images.push(img.src);

    item.addEventListener('click', () => {
      currentLightboxImages = images;
      openLightbox(images[index], index);
    });
  });
}

// ============================================================
// SMOOTH SCROLL for anchor links
// ============================================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ============================================================
// SEARCH BAR – Enter key support
// ============================================================
['citySearch', 'serviceSearch', 'budgetSearch'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
});

// ============================================================
// BACK TO TOP
// ============================================================
function createBackToTop() {
  const btn = document.createElement('button');
  btn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
  btn.style.cssText = `
    position:fixed;bottom:32px;right:32px;z-index:800;
    width:46px;height:46px;border-radius:50%;
    background:linear-gradient(135deg,var(--gold),var(--gold-dark));
    color:white;border:none;cursor:pointer;
    box-shadow:0 4px 20px rgba(201,168,76,0.4);
    transition:all 0.3s ease;
    display:none;align-items:center;justify-content:center;font-size:1rem;
  `;

  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  btn.addEventListener('mouseenter', () => { btn.style.transform = 'translateY(-3px)'; });
  btn.addEventListener('mouseleave', () => { btn.style.transform = 'translateY(0)'; });

  document.body.appendChild(btn);

  window.addEventListener('scroll', () => {
    btn.style.display = window.scrollY > 400 ? 'flex' : 'none';
  });
}

// ============================================================
// URL PARAM PRE-FILL (photographers page)
// ============================================================
function prefillFromURL() {
  const params = new URLSearchParams(window.location.search);
  const cityEl = document.getElementById('filterCity');
  const serviceEl = document.getElementById('filterService');

  if (cityEl && params.get('city')) cityEl.value = params.get('city');
  if (serviceEl && params.get('service')) serviceEl.value = params.get('service');
}

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  heroSlider.init();
  initScrollAnimations();
  initAlbumLightbox();
  createBackToTop();
  prefillFromURL();

  // Animate hero counters on load (after short delay)
  setTimeout(() => {
    const heroStats = document.querySelector('.hero-stats');
    if (heroStats) animateCounters(heroStats);
  }, 800);

  // Add transparent class to hero navbar only if hero exists
  const hero = document.getElementById('hero');
  if (hero && navbar) {
    navbar.classList.add('transparent');
    navbar.classList.remove('scrolled');
    window.dispatchEvent(new Event('scroll'));
  }
});

