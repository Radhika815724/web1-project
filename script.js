// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Mobile menu toggle
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navMenu.classList.toggle('active');
});

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navMenu.classList.remove('active');
    });
});

// Scroll animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('animate');
        }
    });
}, observerOptions);

// Add fade-in class to elements that should animate on scroll
const animateElements = document.querySelectorAll('.about-content, .services-grid, .contact-content, .footer-content');

animateElements.forEach(element => {
    element.classList.add('fade-in');
    observer.observe(element);
});

// Navbar background change on scroll
const navbar = document.querySelector('.navbar');
let lastScrollY = window.scrollY;

window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;

    if (currentScrollY > 100) {
        navbar.style.background = 'rgba(255, 255, 255, 0.95)';
        navbar.style.backdropFilter = 'blur(20px)';
    } else {
        navbar.style.background = 'rgba(255, 255, 255, 0.1)';
        navbar.style.backdropFilter = 'blur(10px)';
    }

    lastScrollY = currentScrollY;
});

// Parallax effect for hero background
window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset;
    const heroBg = document.querySelector('.hero-bg');
    if (heroBg) {
        heroBg.style.transform = `translateY(${scrolled * 0.5}px)`;
    }
});

// Form submission using backend API
const contactForm = document.querySelector('#contact-form');
const formResponse = document.querySelector('#form-response');

if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = {
            name: document.querySelector('#contact-name').value,
            email: document.querySelector('#contact-email').value,
            message: document.querySelector('#contact-message').value
        };

        formResponse.textContent = 'Sending your message...';
        formResponse.style.color = '#fff';

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (!response.ok) {
                formResponse.textContent = result.error || 'Unable to send the message. Please try again.';
                formResponse.style.color = '#ffdddd';
                return;
            }

            formResponse.textContent = result.message;
            formResponse.style.color = '#d4f5d4';
            contactForm.reset();
        } catch (error) {
            formResponse.textContent = 'Network error. Please try again later.';
            formResponse.style.color = '#ffdddd';
            console.error(error);
        }
    });
}

// Add loading animation
window.addEventListener('load', () => {
    document.body.classList.add('loaded');
});

// Service cards hover effect enhancement
const serviceCards = document.querySelectorAll('.service-card');

serviceCards.forEach(card => {
    card.addEventListener('mouseenter', () => {
        card.style.transform = 'translateY(-10px) scale(1.02)';
    });

    card.addEventListener('mouseleave', () => {
        card.style.transform = 'translateY(0) scale(1)';
    });
});

// CTA button ripple effect
const ctaButton = document.querySelector('.cta-button');

ctaButton.addEventListener('click', (e) => {
    const ripple = document.createElement('span');
    ripple.style.position = 'absolute';
    ripple.style.borderRadius = '50%';
    ripple.style.background = 'rgba(255, 255, 255, 0.6)';
    ripple.style.transform = 'scale(0)';
    ripple.style.animation = 'ripple 0.6s linear';
    ripple.style.left = (e.offsetX - 10) + 'px';
    ripple.style.top = (e.offsetY - 10) + 'px';
    ripple.style.width = '20px';
    ripple.style.height = '20px';

    ctaButton.appendChild(ripple);

    setTimeout(() => {
        ripple.remove();
    }, 600);
});

// Add ripple animation to CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Authentication check for Get Started button
const getStartedBtn = document.getElementById('getStartedBtn');

if (getStartedBtn) {
    getStartedBtn.addEventListener('click', async () => {
        try {
            // Check if user is authenticated
            const response = await fetch('/api/check-auth');
            const result = await response.json();

            if (result.loggedIn) {
                // User is logged in, redirect to dashboard
                window.location.href = '/dashboard';
            } else {
                // User is not logged in, show alert and redirect to login
                alert('Please login first to access the dashboard.');
                window.location.href = '/login';
            }
        } catch (error) {
            console.error('Error checking authentication:', error);
            alert('An error occurred. Please try again.');
        }
    });
}