// Ultra Pro Packers & Movers - JavaScript functionality

document.addEventListener('DOMContentLoaded', function () {
    // 1. Core Visuals & UI
    initializeNavigation();
    initializeNavigationObserver();
    initializeMobileMenu();
    initializeServiceCardTilt();
    initializeScrollEffects();
    initializeRevealObserver(); // Integrated animations & stats

    // 2. Interactive Lead Capture
    initializeContactForm(); // Restored
    initializeServicesTabs();
    initializeLocalitySearch();
    initializeFaqSearch();
    initializeGalleryFilters();

    // 3. Authority & Tracking
    initializeEventTracking();
});

// Navigation functionality
function initializeNavigation() {
    const navLinks = document.querySelectorAll('.nav-link, .nav-dropdown-link, .mobile-drawer-link, .footer-links .nav-link');
    const pathName = window.location.pathname.split('/').pop() || 'index.html';

    navLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            const href = this.getAttribute('href') || '';
            if (href.startsWith('#') || (href.includes('#') && href.startsWith(pathName + '#'))) {
                const hash = href.substring(href.indexOf('#'));
                const targetSection = document.querySelector(hash);
                if (targetSection) {
                    e.preventDefault();
                    closeMobileMenu();
                    closeMoreMenu();
                    smoothScrollTo(targetSection);
                    return;
                }
            }
            if (this.classList.contains('mobile-drawer-link')) {
                closeMobileMenu();
            }
        });
    });

    // More dropdown behaviour (G6.7)
    const moreItem = document.querySelector('.nav-more-item');
    const moreBtn = document.getElementById('navMoreBtn');
    const moreMenu = document.getElementById('navMoreMenu');
    if (moreItem && moreBtn && moreMenu) {
        moreBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            const isOpen = moreBtn.getAttribute('aria-expanded') === 'true';
            if (isOpen) closeMoreMenu();
            else openMoreMenu();
        });

        moreBtn.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    openMoreMenu();
                    const first = moreMenu.querySelector('a');
                    if (first) first.focus();
                }
            } else if (e.key === 'Escape') {
                closeMoreMenu();
                moreBtn.focus();
            }
        });

        const dropLinks = Array.from(moreMenu.querySelectorAll('a'));
        dropLinks.forEach((lnk, idx) => {
            lnk.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    dropLinks[(idx + 1) % dropLinks.length].focus();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    dropLinks[(idx - 1 + dropLinks.length) % dropLinks.length].focus();
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    closeMoreMenu();
                    moreBtn.focus();
                }
            });
        });

        moreItem.addEventListener('mouseenter', function () {
            if (window.innerWidth >= 1024) openMoreMenu();
        });
        moreItem.addEventListener('mouseleave', function () {
            if (window.innerWidth >= 1024) closeMoreMenu();
        });
        moreItem.addEventListener('focusout', function (e) {
            if (!moreItem.contains(e.relatedTarget)) {
                closeMoreMenu();
            }
        });
        document.addEventListener('click', function (e) {
            if (!moreItem.contains(e.target)) {
                closeMoreMenu();
            }
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeMoreMenu();
        });
    }
}

function openMoreMenu() {
    const moreBtn = document.getElementById('navMoreBtn');
    const moreMenu = document.getElementById('navMoreMenu');
    if (moreBtn && moreMenu) {
        moreMenu.hidden = false;
        moreBtn.setAttribute('aria-expanded', 'true');
    }
}

function closeMoreMenu() {
    const moreBtn = document.getElementById('navMoreBtn');
    const moreMenu = document.getElementById('navMoreMenu');
    if (moreBtn && moreMenu) {
        moreMenu.hidden = true;
        moreBtn.setAttribute('aria-expanded', 'false');
    }
}

// Smooth scrolling functionality
function smoothScrollTo(element) {
    const headerHeight = document.querySelector('.header').offsetHeight;
    const targetPosition = element.getBoundingClientRect().top + window.pageYOffset - headerHeight - 20;

    window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
    });
}

// Scroll to contact section (used by quote buttons)
/**
 * Scrolls smoothly to the contact section of the page and focuses on the first input field.
 * If the contact section exists, it uses `smoothScrollTo` to scroll to it,
 * then after a short delay, focuses the input field with the ID 'name' if present.
 */
function scrollToContact() {
    const contactSection = document.getElementById('contact');
    if (contactSection) {
        smoothScrollTo(contactSection);
        // Focus on the first form field after scrolling
        setTimeout(() => {
            const firstInput = document.getElementById('name');
            if (firstInput) {
                firstInput.focus();
            }
        }, 500);
    }
}

// Update active navigation link based on scroll position - Re-implemented with IntersectionObserver for efficiency
function initializeNavigationObserver() {
    if (!document.body.classList.contains('home-page')) return;
    const navLinks = document.querySelectorAll('.nav-link, .nav-dropdown-link');
    const sections = document.querySelectorAll('section[id]');

    if (!sections.length || !navLinks.length) return;

    const options = {
        rootMargin: '-20% 0px -70% 0px',
        threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const id = entry.target.getAttribute('id');
                navLinks.forEach(link => {
                    const href = link.getAttribute('href') || '';
                    if (href.includes('#')) {
                        link.classList.toggle('active', href === `#${id}` || href.endsWith(`#${id}`));
                    }
                });
            }
        });
    }, options);

    sections.forEach(section => observer.observe(section));
}

// Mobile menu drawer functionality (G6.8 - G6.11)
let lastFocusedBeforeDrawer = null;

function initializeMobileMenu() {
    const toggleBtn = document.getElementById('mobileMenuToggle');
    const drawer = document.getElementById('mobileNavDrawer');
    const overlay = document.getElementById('mobileNavOverlay');
    const closeBtn = document.getElementById('mobileDrawerClose');
    const drawerQuoteBtn = document.getElementById('mobileDrawerQuoteBtn');

    if (toggleBtn && drawer) {
        toggleBtn.addEventListener('click', function () {
            toggleMobileMenu();
        });
        if (closeBtn) {
            closeBtn.addEventListener('click', closeMobileMenu);
        }
        if (overlay) {
            overlay.addEventListener('click', closeMobileMenu);
        }
        if (drawerQuoteBtn) {
            drawerQuoteBtn.addEventListener('click', function () {
                closeMobileMenu();
                if (typeof window.openQuoteModal === 'function') {
                    window.openQuoteModal();
                }
            });
        }

        document.addEventListener('keydown', function (e) {
            if (!document.body.classList.contains('drawer-open')) return;
            if (e.key === 'Escape') {
                e.preventDefault();
                closeMobileMenu();
                return;
            }
            if (e.key === 'Tab') {
                const focusables = drawer.querySelectorAll('a[href], button:not([disabled])');
                if (!focusables.length) return;
                const first = focusables[0];
                const last = focusables[focusables.length - 1];
                if (e.shiftKey && document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 1023) {
                closeMobileMenu();
            }
        });
    }
}

function toggleMobileMenu() {
    const isOpen = document.body.classList.contains('drawer-open');
    if (isOpen) {
        closeMobileMenu();
    } else {
        openMobileMenu();
    }
}

function openMobileMenu() {
    const toggleBtn = document.getElementById('mobileMenuToggle');
    const drawer = document.getElementById('mobileNavDrawer');
    const overlay = document.getElementById('mobileNavOverlay');
    if (!drawer || !toggleBtn) return;

    lastFocusedBeforeDrawer = document.activeElement;
    drawer.hidden = false;
    if (overlay) overlay.hidden = false;
    document.body.classList.add('drawer-open');
    toggleBtn.classList.add('active');
    toggleBtn.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => {
        drawer.classList.add('is-open');
        const firstLink = drawer.querySelector('.mobile-drawer-link, button');
        if (firstLink) firstLink.focus();
    });
}

function closeMobileMenu() {
    const toggleBtn = document.getElementById('mobileMenuToggle');
    const drawer = document.getElementById('mobileNavDrawer');
    const overlay = document.getElementById('mobileNavOverlay');
    if (!drawer || !toggleBtn) return;
    if (!document.body.classList.contains('drawer-open') && drawer.hidden) return;

    drawer.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
    toggleBtn.classList.remove('active');
    toggleBtn.setAttribute('aria-expanded', 'false');
    drawer.hidden = true;
    if (overlay) overlay.hidden = true;
    if (lastFocusedBeforeDrawer && typeof lastFocusedBeforeDrawer.focus === 'function') {
        lastFocusedBeforeDrawer.focus();
        lastFocusedBeforeDrawer = null;
    }
}

// Contact form functionality
function initializeContactForm() {
    // 1. Main Landing Page Form
    const contactForm = document.getElementById('quoteForm');
    if (contactForm) {
        contactForm.addEventListener('submit', handleFormSubmission);
        const formInputs = contactForm.querySelectorAll('input, select, textarea');
        formInputs.forEach(input => {
            input.addEventListener('input', (e) => {
                clearFieldError(e);
                if (e.target.type === 'tel') formatPhoneInput(e);
            });
        });
    }

    // 2. Quote Modal Form
    const modalForm = document.getElementById('modalQuoteForm');
    if (modalForm) {
        modalForm.addEventListener('submit', handleFormSubmission);
        const modalInputs = modalForm.querySelectorAll('input, select, textarea');
        modalInputs.forEach(input => {
            input.addEventListener('input', (e) => {
                clearFieldError(e);
                if (e.target.type === 'tel') formatPhoneInput(e);
            });
        });
    }
}

// Phone input formatter
function formatPhoneInput(e) {
    const input = e.target;
    // Strip non-numeric characters
    const cleaned = input.value.replace(/\D/g, '');
    if (input.value !== cleaned) {
        input.value = cleaned;
    }
}

// Handle form submission
function handleFormSubmission(e) {
    e.preventDefault();

    const form = e.target;

    // Validate all fields before submission
    if (validateForm(form)) {
        const formData = new FormData(form);
        const formValues = Object.fromEntries(formData.entries());

        // Show loading state
        showFormLoading(form);

        // Submit to Vercel API
        submitToAPI(formValues, form);
    } else {
        // Validation failed - red borders and error messages will be shown by validateForm
    }
}

// Form validation
function validateForm(form) {
    let isValid = true;
    const allFields = form.querySelectorAll('input, select, textarea');

    allFields.forEach(field => {
        const fieldValid = validateField({ target: field });
        if (!fieldValid) {
            isValid = false;
        }
    });

    return isValid;
}

// Validate individual field
function validateField(e) {
    const field = e.target;
    const value = field.value.trim();
    const fieldType = field.type;
    const fieldName = field.name;

    // Remove existing error
    clearFieldError(e);

    let isValid = true;
    let errorMessage = '';

    // 1. Check if required field is empty
    if (field.hasAttribute('required') && !value) {
        isValid = false;
        errorMessage = 'This field is required';
    }
    // 2. Name validation (Alphabet only, max 50)
    else if (fieldName === 'name') {
        const nameRegex = /^[A-Za-z\s]+$/;
        if (!nameRegex.test(value)) {
            isValid = false;
            errorMessage = 'Please use alphabets only';
        } else if (value.length > 50) {
            isValid = false;
            errorMessage = 'Maximum 50 characters allowed';
        }
    }
    // 3. Phone validation (Exactly 10 digits, allows starting with 0)
    else if (fieldType === 'tel' && value) {
        const digits = value.replace(/\D/g, '');
        if (digits.length !== 10) {
            isValid = false;
            errorMessage = 'Please enter exactly 10 digits';
        }
    }
    // 4. Email validation (Standard format, max 60)
    else if (fieldType === 'email' && value) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            isValid = false;
            errorMessage = 'Invalid email address';
        } else if (value.length > 60) {
            isValid = false;
            errorMessage = 'Maximum 60 characters allowed';
        }
    }
    // 5. Select field validation
    else if (field.tagName === 'SELECT' && field.hasAttribute('required') && !value) {
        isValid = false;
        errorMessage = 'Please select an option';
    }
    // 6. Generic length checks (Moving From/To: 124, Notes: 255)
    else if ((fieldName === 'moving_from' || fieldName === 'moving_to') && value.length > 124) {
        isValid = false;
        errorMessage = 'Maximum 124 characters allowed';
    }
    else if (fieldName === 'additional_info' && value.length > 255) {
        isValid = false;
        errorMessage = 'Maximum 255 characters allowed';
    }
    // 7. Date validation (Future date and max 2 months)
    else if (fieldName === 'moving_date' && value) {
        const selectedDate = new Date(value);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const maxDate = new Date();
        maxDate.setMonth(maxDate.getMonth() + 2);
        maxDate.setHours(23, 59, 59, 999);

        if (selectedDate < today) {
            isValid = false;
            errorMessage = 'Please select a future date';
        } else if (selectedDate > maxDate) {
            isValid = false;
            errorMessage = 'Booking max 2 months in advance';
        }
    }

    if (!isValid) {
        showFieldError(field, errorMessage);
    }

    return isValid;
}

// Show field error
function showFieldError(field, message) {
    field.classList.add('error');

    // Add error message class for CSS-based styling
    const errorElement = document.createElement('div');
    errorElement.className = 'error-message';
    errorElement.textContent = message;

    field.parentNode.appendChild(errorElement);
}

// Clear field error
function clearFieldError(e) {
    const field = e.target;
    field.classList.remove('error');

    const errorMessage = field.parentNode.querySelector('.error-message');
    if (errorMessage) {
        errorMessage.remove();
    }
}

// Show form loading state
function showFormLoading(form) {
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = true;
        submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    }
}

// Show form success state
function showFormSuccess(form, formValues = {}) {
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Send Quote Request';
    }

    // 1. Fire GA4 standard lead generation event
    if (typeof gtag === 'function') {
        gtag('event', 'generate_lead', {
            'event_category': 'Leads',
            'event_label': 'Quote Form Submission',
            'service': formValues.service || 'unknown',
            'form_id': form.id || 'quoteForm',
            'value': 1.0,
            'currency': 'INR'
        });
        console.log('Lead conversion tracked in GA4 successfully');
    }

    // 2. Clear form
    form.reset();

    // 3. Close quote modal if open
    closeQuoteModal();

    // 4. Redirect to Dedicated Thank You Page
    setTimeout(() => {
        window.location.href = 'thank-you.html';
    }, 250);
}

function resetFormSubmitButton(form) {
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Send Quote Request';
    }
}

// API Submission
async function submitToAPI(data, form) {
    const API_ENDPOINT = '/.netlify/functions/quote';

    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            showFormSuccess(form, data);
        } else {
            console.error('Submission failed with status:', response.status);
            // TR0UBLESH00TING: Uncomment line below to see detailed server error
            // alert('Server Error: ' + response.status + ' ' + response.statusText);
            resetFormSubmitButton(form);
        }
    } catch (error) {
        console.error('API Connection Error:', error);
        // TR0UBLESH00TING: Uncomment line below if form is stuck in 'Sending...'
        // alert('Connection Error: Could not reach the server.');
        resetFormSubmitButton(form);
    }
}

// Function to update modal messages based on time (9 PM - 6 AM off-hours)
function updateDynamicModalText() {
    const quoteMsgEl = document.getElementById('quote-modal-msg');
    const successMsgEl = document.getElementById('success-modal-msg');

    if (!quoteMsgEl && !successMsgEl) return;

    const now = new Date();
    const hour = now.getHours();

    // Check if current time is between 9 PM (21) and 7 AM (7)
    const isOffHours = hour >= 21 || hour < 7;

    if (isOffHours) {
        const offHoursMsg = "Note: Call & quote hours are 7 AM – 9 PM. Our team will reach out as soon as we open at 7 AM.";
        if (quoteMsgEl) quoteMsgEl.textContent = `Fill in the details below. ${offHoursMsg}`;
        if (successMsgEl) successMsgEl.textContent = `Your quote request has been received successfully. ${offHoursMsg}`;
    } else {
        // Business Hours
        if (quoteMsgEl) quoteMsgEl.textContent = "Fill in the details below and we'll get back to you within 30 minutes.";
        if (successMsgEl) successMsgEl.textContent = "Your quote request has been received successfully. Our team will contact you within 30 minutes.";
    }
}

// Modal functions
function openQuoteModal(serviceVal = null) {
    const modal = document.getElementById('quoteModal');
    if (modal) {
        updateDynamicModalText(); // Update message based on time
        
        // Auto-select service in dropdown if specified
        if (serviceVal) {
            const serviceSelect = document.getElementById('modal-service');
            if (serviceSelect) {
                serviceSelect.value = serviceVal;
            }
        }

        modal.classList.add('active');
        document.documentElement.classList.add('modal-open');
        document.body.classList.add('modal-open');
        // Small delay to allow CSS transition, then focus
        setTimeout(() => {
            const firstInput = document.getElementById('modal-name');
            if (firstInput) firstInput.focus();
        }, 400);
    }
}

function closeQuoteModal() {
    const modal = document.getElementById('quoteModal');
    if (modal) {
        modal.classList.remove('active');
        document.documentElement.classList.remove('modal-open');
        document.body.classList.remove('modal-open');
    }
}

function closeModal(modalId = 'successModal') {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.documentElement.classList.remove('modal-open');
        document.body.classList.remove('modal-open');
    }
}


// Initialize scroll effects
function initializeScrollEffects() {
    // Add scroll event for header background
    window.addEventListener('scroll', function () {
        const header = document.querySelector('.header');
        if (window.scrollY > 100) {
            header.style.backgroundColor = 'var(--color-surface)';
            header.style.boxShadow = 'var(--shadow-md)';
        } else {
            header.style.backgroundColor = 'var(--color-surface)';
            header.style.boxShadow = 'var(--shadow-sm)';
        }
    });
}

// Unified Reveal Observer for animations and custom triggers
function initializeRevealObserver() {
    const options = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = entry.target;

                // 1. Core Animation Trigger
                target.classList.add('animate');

                // 2. Specialized Triggers (Stats Counter)
                if (target.id === 'stat-projects' && !target.dataset.started) {
                    target.dataset.started = 'true';
                    animateStatsCounter(target);
                }

                // Stop observing if it's a one-time animation
                if (!target.hasAttribute('data-animate-repeat')) {
                    obs.unobserve(target);
                }
            }
        });
    }, options);

    // Register all elements
    const revealElements = document.querySelectorAll('.service-card, .contact-item, .about-text, [data-animate], #stat-projects');
    revealElements.forEach(el => observer.observe(el));
}
function animateStatsCounter(el) {
    const targetText = el.textContent.trim();
    const match = targetText.match(/(\d[\d,]*)/);
    if (!match) return;

    const target = parseInt(match[1].replace(/,/g, ''), 10);
    const suffix = targetText.replace(match[1], '');
    const duration = 1400;
    const formatNumber = (n) => n.toLocaleString('en-IN');

    const start = performance.now();
    const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        const ease = 1 - Math.pow(1 - p, 3); // cubic out
        const current = Math.floor(target * ease);
        el.textContent = `${formatNumber(current)}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = `${formatNumber(target)}${suffix}`;
    };
    requestAnimationFrame(tick);
}

function initializeServiceCardTilt() {
    const cards = document.querySelectorAll('.service-card');
    if (!cards.length) return;

    const clamp = (num, min, max) => Math.min(Math.max(num, min), max);

    cards.forEach(card => {
        let rafId = null;

        const getRect = () => card.getBoundingClientRect();
        const maxTilt = 10; // degrees
        const maxZ = 30; // px

        const onMove = (e) => {
            const rect = getRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dx = e.clientX - cx;
            const dy = e.clientY - cy;

            const nx = clamp(dx / (rect.width / 2), -1, 1);
            const ny = clamp(dy / (rect.height / 2), -1, 1);

            const rotateY = nx * maxTilt;
            const rotateX = -ny * maxTilt;

            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(() => {
                card.classList.add('is-tilting');
                card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px) scale(1.03)`;
                const inner = card.querySelector('.service-card-inner') || card;
                inner.style.transform = `translateZ(${(Math.abs(nx) + Math.abs(ny)) * (maxZ / 1.6)}px)`;
            });
        };

        const onLeave = () => {
            if (rafId) cancelAnimationFrame(rafId);
            card.classList.remove('is-tilting');
            card.style.transform = '';
            const inner = card.querySelector('.service-card-inner') || card;
            inner.style.transform = '';
        };

        card.addEventListener('mouseenter', () => card.classList.add('is-tilting'));
        card.addEventListener('mousemove', onMove);
        card.addEventListener('mouseleave', onLeave);

        // Touch fallback: gentle pop
        card.addEventListener('touchstart', () => {
            card.classList.add('is-tilting');
            card.style.transform = 'translateY(-8px) scale(1.03)';
            const inner = card.querySelector('.service-card-inner') || card;
            inner.style.transform = 'translateZ(20px)';
        }, { passive: true });
        card.addEventListener('touchend', onLeave, { passive: true });
        card.addEventListener('touchcancel', onLeave, { passive: true });
    });
}

// Consolidated Event Tracking for GA4
function initializeEventTracking() {
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        const button = e.target.closest('button');

        // 1. Link Tracking (Phone, WhatsApp, Email, Pricing, Gallery)
        if (link) {
            const href = link.getAttribute('href') || '';

            // A. Phone Link Click (Direct Call Lead)
            if (href.startsWith('tel:')) {
                let location = 'content';
                if (link.closest('.hero')) location = 'hero_cta';
                else if (link.closest('.header')) location = 'header_phone';
                else if (link.closest('.sticky-cta')) location = 'mobile_sticky_bar';
                else if (link.closest('.contact')) location = 'contact_section';
                else if (link.closest('.footer')) location = 'footer_phone';

                trackGA4Event('phone_click', {
                    'event_category': 'Contact',
                    'event_label': href.replace('tel:', ''),
                    'location': location
                });
            }
            // B. WhatsApp Link Click (Chat Lead)
            else if (href.includes('wa.me') || href.includes('whatsapp.com')) {
                let location = 'content';
                if (link.closest('.sticky-cta')) location = 'mobile_sticky_bar';
                else if (link.classList.contains('whatsapp-float')) location = 'desktop_floating';

                trackGA4Event('whatsapp_click', {
                    'event_category': 'Contact',
                    'event_label': 'WhatsApp Chat',
                    'location': location
                });
            }
            // C. Email Link Click
            else if (href.startsWith('mailto:')) {
                trackGA4Event('email_click', {
                    'event_category': 'Contact',
                    'event_label': href.replace('mailto:', '')
                });
            }
            // D. View Detailed Pricing Plan Click
            else if (href.includes('pricing.html') || link.closest('.pricing-cta-wrap')) {
                const isPreview = link.closest('.pricing-preview') || link.closest('.pricing-cta-wrap');
                trackGA4Event('view_pricing', {
                    'event_category': 'Engagement',
                    'event_label': 'View Detailed Pricing Plans',
                    'location': isPreview ? 'homepage_preview' : 'navigation'
                });
            }
            // E. View More of Our Work (Gallery Click)
            else if (href.includes('gallery.html') || link.id === 'thankYouGalleryBtn' || link.closest('.gallery-actions')) {
                let loc = 'navigation';
                if (link.id === 'thankYouGalleryBtn') loc = 'thank_you_page';
                else if (link.closest('.gallery-actions')) loc = 'homepage_preview';

                trackGA4Event('view_gallery', {
                    'event_category': 'Engagement',
                    'event_label': 'View More Works',
                    'location': loc
                });
            }
        }

        // 2. Button Tracking (Quote triggers)
        if (button) {
            const isQuoteBtn = button.classList.contains('quote-btn') ||
                button.classList.contains('hero-cta') ||
                button.classList.contains('service-quote-btn') ||
                button.classList.contains('mobile-quote-card-btn') ||
                button.classList.contains('mobile-contact-quote-btn');

            if (isQuoteBtn && !button.type?.includes('submit')) {
                let loc = 'service_card';
                if (button.classList.contains('hero-cta')) loc = 'hero';
                else if (button.classList.contains('quote-btn')) loc = 'header';
                else if (button.classList.contains('mobile-contact-quote-btn') || button.classList.contains('mobile-quote-card-btn')) loc = 'mobile_contact_section';

                trackGA4Event('quote_button_click', {
                    'event_category': 'Engagement',
                    'event_label': button.textContent.trim(),
                    'location': loc
                });
            }
        }
    });
}

// Clean GA4 Event Tracking Helper (Option A: GA4 Key Events linked to Google Ads)
function trackGA4Event(name, params = {}) {
    if (typeof gtag !== 'function') return;
    gtag('event', name, params);
    console.log(`[GA4 Event] ${name}:`, params);
}

// Removed: Now handled by unified reveal observer

let activeAccordionTimeout = null;

function initializeServicesTabs() {
    const serviceGroups = document.querySelectorAll('.service-group');
    if (!serviceGroups.length) return;

    serviceGroups.forEach(group => {
        const trigger = group.querySelector('.service-trigger');
        if (!trigger) return;

        trigger.addEventListener('click', (e) => {
            const isMobile = window.innerWidth <= 768;
            const isAlreadyActive = group.classList.contains('active');

            if (isAlreadyActive) {
                // If user clicks currently open service, toggle it closed
                group.classList.remove('active');
                return;
            }

            if (!isMobile) {
                // Desktop: clean single-active tab switch
                serviceGroups.forEach(g => g.classList.remove('active'));
                group.classList.add('active');
                return;
            }

            // Mobile Accordion: Simply open the clicked item and scroll to viewport (don't close previous item)
            // 1. Open the tapped item
            group.classList.add('active');

            // 2. Smoothly scroll directly to the tapped item
            requestAnimationFrame(() => {
                const headerOffset = 80;
                const rect = group.getBoundingClientRect();
                const targetTop = window.pageYOffset + rect.top - headerOffset;

                window.scrollTo({
                    top: Math.max(0, targetTop),
                    behavior: 'smooth'
                });
            });
        });
    });
}




// Global functions to make them available
window.scrollToContact = scrollToContact;
window.toggleMobileMenu = toggleMobileMenu;
window.closeModal = closeModal;
window.openQuoteModal = openQuoteModal;
window.closeQuoteModal = closeQuoteModal;
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;

// Lightbox Modal Functions
function openLightbox(imgSrc, captionText) {
    const modal = document.getElementById('lightboxModal');
    const img = document.getElementById('lightboxImg');
    const caption = document.getElementById('lightboxCaption');
    if (modal && img) {
        img.src = imgSrc;
        if (caption) caption.textContent = captionText;
        modal.classList.add('active');
        document.body.classList.add('modal-open');
    }
}

function closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    if (modal) {
        modal.classList.remove('active');
        document.body.classList.remove('modal-open');
    }
}

// Gallery Category Filter Functionality
function initializeGalleryFilters() {
    const filterBtns = document.querySelectorAll('.gallery-filter-btn');
    const items = document.querySelectorAll('.gallery-page-grid .gallery-item');
    if (!filterBtns.length || !items.length) return;

    filterBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            const filter = this.getAttribute('data-filter');

            items.forEach(item => {
                const itemCat = item.getAttribute('data-category');
                if (filter === 'all' || itemCat === filter || (filter === 'home' && (itemCat === 'packing' || itemCat === 'custom'))) {
                    item.style.display = '';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });
}

// Locality Search functionality (SEO safe)
function initializeLocalitySearch() {
    const searchInput = document.getElementById('areaSearchInput');
    const feedback = document.getElementById('areaSearchFeedback');
    const areaSections = document.querySelectorAll('.area-section p');
    
    if (!searchInput || !areaSections.length) return;

    // Dynamically wrap raw text nodes in span.area-item
    areaSections.forEach(p => {
        const nodes = Array.from(p.childNodes);
        p.innerHTML = '';
        nodes.forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) {
                const fullText = node.textContent;
                const trimmedText = fullText.trim();
                if (trimmedText) {
                    const leadingSpaceCount = fullText.length - fullText.trimStart().length;
                    const trailingSpaceCount = fullText.length - fullText.trimEnd().length;
                    
                    if (leadingSpaceCount > 0) {
                        p.appendChild(document.createTextNode(' '.repeat(leadingSpaceCount)));
                    }
                    
                    const span = document.createElement('span');
                    span.className = 'area-item';
                    span.textContent = trimmedText;
                    p.appendChild(span);
                    
                    if (trailingSpaceCount > 0) {
                        p.appendChild(document.createTextNode(' '.repeat(trailingSpaceCount)));
                    }
                } else {
                    p.appendChild(node.cloneNode(true));
                }
            } else {
                p.appendChild(node.cloneNode(true));
            }
        });
    });

    const areaItems = document.querySelectorAll('.area-item');
    
    searchInput.addEventListener('input', function() {
        const query = this.value.trim().toLowerCase();
        
        // Clear previous highlights & feedback
        areaItems.forEach(item => item.classList.remove('area-dot-highlight'));
        if (feedback) {
            feedback.className = 'area-search-feedback';
            feedback.innerHTML = '';
        }

        if (!query) return;

        let matches = [];
        let exactMatch = null;

        areaItems.forEach(item => {
            const name = item.textContent.trim().toLowerCase();
            if (name.includes(query)) {
                matches.push(item);
                if (name === query) exactMatch = item;
            }
        });

        if (feedback) {
            if (matches.length > 0) {
                matches.forEach(item => item.classList.add('area-dot-highlight'));
                feedback.classList.add('success');
                const matchName = exactMatch ? exactMatch.textContent.trim() : matches[0].textContent.trim();
                feedback.innerHTML = `<i class="fas fa-check-circle"></i> Yes, we serve <strong>${matchName}</strong>! <button class="btn btn--primary btn--sm" onclick="openQuoteModal()" style="margin-left: 10px; padding: 4px 12px; font-size: 12px; border-radius: 4px; display: inline-block;">Get Quote</button>`;
            } else {
                feedback.classList.add('error');
                feedback.innerHTML = `<i class="fas fa-info-circle"></i> Locality not found? We still serve most of Chennai. <button class="btn btn--primary btn--sm" onclick="openQuoteModal()" style="margin-left: 10px; padding: 4px 12px; font-size: 12px; border-radius: 4px; display: inline-block;">Request Quote</button>`;
            }
        }
    });
}

// FAQ Search functionality
function initializeFaqSearch() {
    const searchInput = document.getElementById('faqSearchInput');
    const faqGroups = document.querySelectorAll('.faq .service-group');
    const categories = document.querySelectorAll('.faq-category-title');
    const noResults = document.getElementById('faqNoResults');
    
    if (!searchInput || !faqGroups.length) return;

    searchInput.addEventListener('input', function() {
        const query = this.value.trim().toLowerCase();
        let visibleCount = 0;

        faqGroups.forEach(group => {
            const trigger = group.querySelector('.service-trigger');
            const panel = group.querySelector('.service-panel');
            
            const triggerText = trigger ? trigger.textContent.toLowerCase() : '';
            const panelText = panel ? panel.textContent.toLowerCase() : '';

            if (triggerText.includes(query) || panelText.includes(query)) {
                group.style.display = 'block';
                visibleCount++;
            } else {
                group.style.display = 'none';
            }
        });

        // Hide/show category headings based on matching items
        categories.forEach(category => {
            const stack = category.nextElementSibling;
            if (stack && stack.classList.contains('faq-modern-stack')) {
                const childGroups = stack.querySelectorAll('.service-group');
                let categoryVisible = false;
                childGroups.forEach(group => {
                    if (group.style.display !== 'none') {
                        categoryVisible = true;
                    }
                });
                category.style.display = categoryVisible ? 'block' : 'none';
            }
        });

        // Toggle no-results container
        if (noResults) {
            noResults.style.display = (visibleCount === 0 && query !== '') ? 'block' : 'none';
        }
    });
}

