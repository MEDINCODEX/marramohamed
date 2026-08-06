// Register GSAP ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
const prefersReducedMotion = reducedMotionMedia.matches;
const mobileMotionMedia = window.matchMedia('(hover: none), (pointer: coarse), (any-pointer: coarse)');
const isCoarsePointer = window.matchMedia('(hover: none), (pointer: coarse), (any-pointer: coarse)').matches;
const isMobileMotionContext = mobileMotionMedia.matches;

// Mobile keeps subtle ambient movement even when the OS requests reduced motion.
// Heavy desktop-only effects still respect the reduced-motion preference.
// PORTFOLIO_MOBILE_BALANCED_MOTION_PASS_V1
const allowAmbientMotion = !prefersReducedMotion || isMobileMotionContext;
const allowEnhancedMotion = !prefersReducedMotion;
const motionProfile = prefersReducedMotion
    ? (isMobileMotionContext ? 'balanced-mobile' : 'reduced')
    : 'full';

document.documentElement.dataset.motionProfile = motionProfile;
document.documentElement.classList.toggle('mobile-motion-enabled', isMobileMotionContext && allowAmbientMotion);

// --- 1. Momentum Scrolling (Lenis) Setup ---
// We configure Lenis to feel heavy and fluid, matching the brutalist aesthetic.
const lenis = new Lenis({
    duration: allowEnhancedMotion ? 1.5 : 0, // Native mobile scroll; enhanced easing stays desktop/full-motion only
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), 
    direction: 'vertical',
    gestureDirection: 'vertical',
    smooth: allowEnhancedMotion,
    smoothTouch: false, // Keep native scroll on mobile for better UX
    touchMultiplier: 2,
});

// Synchronize Lenis scrolling with GSAP ScrollTrigger
lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);


// --- 2. Dynamic Theme Inversion Mechanic ---
// This logic forces the site to invert colors when scrolling into specific sections.
// It watches the ".technical-pillars" section we created in the HTML.

ScrollTrigger.create({
    trigger: ".technical-pillars",
    start: "top 40%", // Triggers when the top of the section reaches 40% down the viewport
    end: "bottom 60%", // Triggers when the bottom leaves
    
    // When scrolling down into the section: Invert to Light Theme
    onEnter: () => document.body.classList.add("theme-light"),
    
    // When scrolling back up into the Hero: Revert to Dark Theme
    onLeaveBack: () => document.body.classList.remove("theme-light"),
    
    // When scrolling down past the section: Revert to Dark Theme (for the Cases/Archive)
    onLeave: () => document.body.classList.remove("theme-light"),
    
    // When scrolling back up into the section from below: Invert to Light Theme
    onEnterBack: () => document.body.classList.add("theme-light"),
});

console.log("Core motion and theme mechanics initialized.");
// --- 3. Three.js Hero Animation (Abstract Data Object) ---
// --- 3. Three.js Hero Animation (Wireframe Polygon shifted to Right) ---
const initThreeJS = () => {
    const container = document.getElementById('canvas-container');
    if (!container) return;

    container.innerHTML = ''; // مسح الـ Canvas القديم

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 6;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // 1. إعادة المضلع القديم (Icosahedron)
    const geometry = new THREE.IcosahedronGeometry(3.2, 1); // حجم مناسب جداً
    
    // 2. إعادة المادة القديمة (الشبكة الفضية)
    const material = new THREE.MeshBasicMaterial({ 
        color: 0x999999, // لون رمادي فضي
        wireframe: true, // شبكة خطوط
        transparent: true,
        opacity: 0.5     // وضوح ممتاز
    });
    
    const shape = new THREE.Mesh(geometry, material);

    const updateShapeLayout = () => {
        shape.position.x = window.innerWidth > 768 ? 2.5 : 0;
        shape.scale.setScalar(window.innerWidth <= 900 ? 0.72 : 1);
    };

    // 🚀 السر هنا: إزاحة المضلع لليمين
    // إذا كانت الشاشة كبيرة (لابتوب) أزحه لليمين (2.5)، وإذا كانت جوال اتركه في المنتصف (0)
    updateShapeLayout();
    
    scene.add(shape);

    // 🚀 جزيئات البيانات (Particles) - التحديث الجديد للفخامة والوضوح
    const particlesGeometry = new THREE.BufferGeometry();
    const particlesCount = allowAmbientMotion ? (window.innerWidth <= 768 ? 700 : 1500) : 250;
    const posArray = new Float32Array(particlesCount * 3);

    for(let i = 0; i < particlesCount * 3; i++) {
        // توزيع الجزيئات في مساحة أوسع (20 بدلاً من 15) لتعطي إحساساً بعمق الفضاء
        posArray[i] = (Math.random() - 0.5) * 20; 
    }

    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    
    const particlesMaterial = new THREE.PointsMaterial({
        size: 0.035,        // تكبير حجم النقاط لتصبح مرئية بوضوح
        color: 0xffffff,    // جعلها بيضاء ساطعة لتتناقض بقوة مع الخلفية
        transparent: true,
        opacity: 0.7,       // زيادة الوضوح وتقليل الشفافية
        blending: THREE.AdditiveBlending // إضافة لمعان (Glow) خفيف للنقاط عند تقاطعها
    });

    const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    scene.add(particlesMesh);

    // Unified pointer interaction: mouse on desktop, touch/pen drag on mobile.
    // PORTFOLIO_MOBILE_MOTION_ICONS_PASS_V1
    let interactionX = 0;
    let interactionY = 0;
    let autoRotationX = 0;
    let autoRotationY = 0;
    let touchTargetRotationX = 0;
    let touchTargetRotationY = 0;
    let activePointerId = null;
    let lastPointerX = 0;
    let lastPointerY = 0;

    renderer.domElement.dataset.touchRotationEnabled = String(allowAmbientMotion && isCoarsePointer);
    renderer.domElement.dataset.motionProfile = motionProfile;
    renderer.domElement.dataset.touchRotationX = '0';
    renderer.domElement.dataset.touchRotationY = '0';
    renderer.domElement.dataset.autoRotationX = '0';
    renderer.domElement.dataset.autoRotationY = '0';

    if (allowEnhancedMotion && !isCoarsePointer) {
        document.addEventListener('mousemove', (event) => {
            interactionX = event.clientX - (window.innerWidth / 2);
            interactionY = event.clientY - (window.innerHeight / 2);
        });
    }

    if (allowAmbientMotion && isCoarsePointer) {
        const updateTouchRotationState = () => {
            renderer.domElement.dataset.touchRotationX = touchTargetRotationX.toFixed(4);
            renderer.domElement.dataset.touchRotationY = touchTargetRotationY.toFixed(4);
        };

        renderer.domElement.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
            activePointerId = event.pointerId;
            lastPointerX = event.clientX;
            lastPointerY = event.clientY;
            try { renderer.domElement.setPointerCapture(event.pointerId); } catch (_) {}
        });

        renderer.domElement.addEventListener('pointermove', (event) => {
            if (event.pointerId !== activePointerId) return;

            const deltaX = event.clientX - lastPointerX;
            const deltaY = event.clientY - lastPointerY;
            lastPointerX = event.clientX;
            lastPointerY = event.clientY;

            touchTargetRotationY += deltaX * 0.012;
            touchTargetRotationX = THREE.MathUtils.clamp(
                touchTargetRotationX + (deltaY * 0.012),
                -1.25,
                1.25
            );
            updateTouchRotationState();
        });

        const stopTouchRotation = (event) => {
            if (event.pointerId !== activePointerId) return;
            try { renderer.domElement.releasePointerCapture(event.pointerId); } catch (_) {}
            activePointerId = null;
        };

        renderer.domElement.addEventListener('pointerup', stopTouchRotation);
        renderer.domElement.addEventListener('pointercancel', stopTouchRotation);
    }

    const clock = new THREE.Clock();
    const autoRotationSpeedY = prefersReducedMotion && isMobileMotionContext ? 0.0014 : 0.003;
    const autoRotationSpeedX = prefersReducedMotion && isMobileMotionContext ? 0.0009 : 0.002;

    // حركة الدوران
    const animate = () => {
        if (allowAmbientMotion) requestAnimationFrame(animate);
        const elapsedTime = clock.getElapsedTime();

        if (allowAmbientMotion) {
            autoRotationY += autoRotationSpeedY;
            autoRotationX += autoRotationSpeedX;
            renderer.domElement.dataset.autoRotationX = autoRotationX.toFixed(4);
            renderer.domElement.dataset.autoRotationY = autoRotationY.toFixed(4);
        }

        particlesMesh.rotation.y = -elapsedTime * 0.02;

        const pointerRotationY = isCoarsePointer ? touchTargetRotationY : interactionX * 0.001;
        const pointerRotationX = isCoarsePointer ? touchTargetRotationX : interactionY * 0.001;
        const targetRotationY = autoRotationY + pointerRotationY;
        const targetRotationX = autoRotationX + pointerRotationX;
        
        shape.rotation.y += 0.05 * (targetRotationY - shape.rotation.y);
        shape.rotation.x += 0.05 * (targetRotationX - shape.rotation.x);

        renderer.render(scene, camera);
    };

    animate();

    // الاستجابة لتغيير حجم الشاشة
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        
        // تحديث مكان المضلع إذا قام المستخدم بتكبير/تصغير النافذة
        updateShapeLayout();
    });
};

initThreeJS();
// Select only direct case visual containers; parallax stays desktop-only.
const caseVisuals = document.querySelectorAll('.case-row > .case-visual');

if (allowEnhancedMotion && window.matchMedia('(min-width: 769px)').matches) {
    caseVisuals.forEach((visual) => {
        gsap.fromTo(visual,
            { y: -50 },
            {
                y: 50,
                ease: "none",
                scrollTrigger: {
                    trigger: visual.parentElement,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true,
                }
            }
        );
    });
} else if (allowAmbientMotion && isMobileMotionContext) {
    caseVisuals.forEach((visual) => {
        gsap.fromTo(visual,
            { y: 16 },
            {
                y: -16,
                ease: "none",
                scrollTrigger: {
                    trigger: visual.parentElement,
                    start: "top 92%",
                    end: "bottom 20%",
                    scrub: 0.8,
                }
            }
        );
    });
}

// --- 5B. Mobile Scroll and Touch Motion ---
const mobileMotionTargets = document.querySelectorAll(
    '.pillar-card, .about-visual, .about-content, .case-content, .case-visual, .metric-card, .archive-item, .footer-cta, .contact-list li'
);

if (isMobileMotionContext && allowAmbientMotion) {
    document.documentElement.classList.add('mobile-motion-runtime');

    mobileMotionTargets.forEach((target, index) => {
        target.classList.add('mobile-motion-target');
        target.style.setProperty('--mobile-motion-delay', `${Math.min((index % 4) * 70, 210)}ms`);
    });

    if ('IntersectionObserver' in window) {
        const mobileMotionObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-mobile-visible');
                observer.unobserve(entry.target);
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -8% 0px',
        });

        mobileMotionTargets.forEach((target) => mobileMotionObserver.observe(target));
    } else {
        mobileMotionTargets.forEach((target) => target.classList.add('is-mobile-visible'));
    }

    document.querySelectorAll('.pillar-card, .metric-card, .archive-item, .case-visual, .profile-photo, .tech-logo, .cert-logo, .contact-list li, .btn-download').forEach((target) => {
        let pulseTimer = null;
        target.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
            target.classList.remove('is-touch-active');
            void target.offsetWidth;
            target.classList.add('is-touch-active');
            window.clearTimeout(pulseTimer);
            pulseTimer = window.setTimeout(() => target.classList.remove('is-touch-active'), 520);
        });
    });
}

// --- 6. Archive Filtering Logic ---
const filterBtns = document.querySelectorAll('.filter-btn');
const archiveItems = document.querySelectorAll('.archive-item');

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        // Remove active class from all buttons
        filterBtns.forEach(b => b.classList.remove('active'));
        // Add active class to clicked button
        btn.classList.add('active');

        const filterValue = btn.getAttribute('data-filter');

        archiveItems.forEach(item => {
            if (filterValue === 'all') {
                item.classList.remove('hidden');
            } else {
                if (item.getAttribute('data-category') === filterValue) {
                    item.classList.remove('hidden');
                } else {
                    item.classList.add('hidden');
                }
            }
        });
        
        // Force ScrollTrigger to recalculate layout height after filtering
        ScrollTrigger.refresh();
    });
});
// --- 6B. Mobile Archive Dashboard Preview ---
const mobileArchivePreviewMedia = window.matchMedia('(max-width: 900px), (hover: none) and (pointer: coarse)');

const closeMobileArchivePreviews = (exceptItem = null) => {
    archiveItems.forEach((item) => {
        if (item === exceptItem) return;

        const toggle = item.querySelector('.mobile-preview-toggle');
        const preview = item.querySelector('.mobile-archive-preview');
        if (!toggle || !preview) return;

        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = 'PREVIEW DASHBOARD';
        preview.classList.remove('is-open');
        preview.hidden = true;
        item.classList.remove('mobile-preview-open');
    });
};

archiveItems.forEach((item, index) => {
    const imageUrl = item.getAttribute('data-image');
    const projectName = item.querySelector('.col-project')?.textContent?.trim() || `Project ${index + 1}`;
    if (!imageUrl || item.querySelector('.mobile-preview-toggle')) return;

    const previewId = `mobile-archive-preview-${index + 1}`;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'mobile-preview-toggle';
    toggle.textContent = 'PREVIEW DASHBOARD';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', previewId);
    toggle.setAttribute('aria-label', `Preview dashboard for ${projectName}`);

    const preview = document.createElement('div');
    preview.className = 'mobile-archive-preview';
    preview.id = previewId;
    preview.hidden = true;

    const image = document.createElement('img');
    image.dataset.src = imageUrl;
    image.alt = `${projectName} dashboard preview`;
    image.loading = 'lazy';
    image.decoding = 'async';
    preview.appendChild(image);

    toggle.addEventListener('click', () => {
        if (!mobileArchivePreviewMedia.matches) return;

        const shouldOpen = toggle.getAttribute('aria-expanded') !== 'true';
        closeMobileArchivePreviews(shouldOpen ? item : null);

        if (shouldOpen) {
            if (!image.getAttribute('src')) image.setAttribute('src', image.dataset.src);
            toggle.setAttribute('aria-expanded', 'true');
            toggle.textContent = 'CLOSE PREVIEW';
            preview.hidden = false;
            preview.classList.add('is-open');
            item.classList.add('mobile-preview-open');
        } else {
            toggle.setAttribute('aria-expanded', 'false');
            toggle.textContent = 'PREVIEW DASHBOARD';
            preview.classList.remove('is-open');
            preview.hidden = true;
            item.classList.remove('mobile-preview-open');
        }
    });

    item.append(toggle, preview);
});

filterBtns.forEach((button) => {
    button.addEventListener('click', () => closeMobileArchivePreviews());
});

const handleArchivePreviewMediaChange = (event) => {
    if (!event.matches) closeMobileArchivePreviews();
};

if (typeof mobileArchivePreviewMedia.addEventListener === 'function') {
    mobileArchivePreviewMedia.addEventListener('change', handleArchivePreviewMediaChange);
} else if (typeof mobileArchivePreviewMedia.addListener === 'function') {
    mobileArchivePreviewMedia.addListener(handleArchivePreviewMediaChange);
}

// --- 7. Functional and accessible navigation ---
const globalNav = document.querySelector('.global-nav');
const navToggle = document.querySelector('.nav-toggle');
const navItems = document.querySelectorAll('.nav-item');

const setNavigationOpen = (isOpen, { focusFirst = false } = {}) => {
    if (!globalNav || !navToggle) return;
    globalNav.classList.toggle('is-open', isOpen);
    document.body.classList.toggle('nav-open', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.querySelector('.nav-toggle-label').textContent = isOpen ? 'CLOSE' : 'MENU';
    if (isOpen && focusFirst) navItems[0]?.focus();
};

navToggle?.addEventListener('click', () => {
    const nextState = navToggle.getAttribute('aria-expanded') !== 'true';
    setNavigationOpen(nextState, { focusFirst: nextState });
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navToggle?.getAttribute('aria-expanded') === 'true') {
        setNavigationOpen(false);
        navToggle.focus();
    }
});

navItems.forEach(item => {
    item.addEventListener('click', () => {
        const targetId = item.getAttribute('data-target');
        const targetElement = document.querySelector(targetId);

        if (targetElement) {
            setNavigationOpen(false);
            lenis.scrollTo(targetElement, {
                offset: -80,
                duration: allowAmbientMotion ? (prefersReducedMotion ? 0.7 : 1.2) : 0,
                easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
            });
        }
    });
});

window.addEventListener('resize', () => {
    if (window.innerWidth > 900) setNavigationOpen(false);
});
// --- 8. Archive Hover Image Reveal (Mouse Follower) ---
const hoverReveal = document.getElementById('hover-image-reveal');
const archiveRows = document.querySelectorAll('.archive-item');

if (hoverReveal && archiveRows.length > 0 && !isCoarsePointer && !prefersReducedMotion) {
    archiveRows.forEach(row => {
        
        // 1. عند دخول الماوس إلى الصف
        row.addEventListener('mouseenter', () => {
            const imgUrl = row.getAttribute('data-image');
            if (imgUrl) {
                // تغيير خلفية الحاوية لتطابق صورة المشروع الخاص بالصف
                hoverReveal.style.backgroundImage = `url('${imgUrl}')`;
                // إضافة كلاس لإظهار الصورة
                hoverReveal.classList.add('visible');
            }
        });

        // 2. عند خروج الماوس من الصف
        row.addEventListener('mouseleave', () => {
            // إخفاء الصورة
            hoverReveal.classList.remove('visible');
        });

        // 3. جعل الصورة تتبع الماوس أثناء حركته داخل الصف
        row.addEventListener('mousemove', (e) => {
            // استخدام GSAP لتحريك الصورة بنعومة شديدة
            gsap.to(hoverReveal, {
                x: e.clientX + 20,  // إزاحة الصورة قليلاً لليمين حتى لا يغطيها مؤشر الماوس
                y: e.clientY - 110, // توسيط الصورة عمودياً بجانب الماوس
                duration: 0.4,      // سرعة التتبع (نعومة الحركة)
                ease: "power3.out"
            });
        });
    });
}











const scrambleElement =
document.getElementById("scramble-name");

if (scrambleElement && !allowAmbientMotion) {
    scrambleElement.innerText = "MARRA";
} else if(scrambleElement){

    const finalText =
    "MARRA";

    const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@";

    let animationPlayed = false;

    ScrollTrigger.create({

        trigger: ".about-section",

        start: "top 65%",

        once: true,

        onEnter: () => {

            if(animationPlayed) return;

            animationPlayed = true;

            let iteration = 0;

            const interval = setInterval(() => {

                scrambleElement.innerText =
                finalText
                .split("")
                .map((letter,index) => {

                    if(index < iteration){
                        return finalText[index];
                    }

                    return chars[
                        Math.floor(
                            Math.random() *
                            chars.length
                        )
                    ];

                })
                .join("");

                if(iteration >= finalText.length){

                    clearInterval(interval);

                }

                iteration += 0.10;

            },10);

        }
    });
}




const scrambleElement2 =
document.getElementById("scramble-name2");

if (scrambleElement2 && !allowAmbientMotion) {
    scrambleElement2.innerText = "MOHAMED";
} else if(scrambleElement2){

    const finalText =
    "MOHAMED";

    const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@";

    let animationPlayed = false;

    ScrollTrigger.create({

        trigger: ".about-section",

        start: "top 65%",

        once: true,

        onEnter: () => {

            if(animationPlayed) return;

            animationPlayed = true;

            let iteration = 0;

            const interval = setInterval(() => {

                scrambleElement2.innerText =
                finalText
                .split("")
                .map((letter,index) => {

                    if(index < iteration){
                        return finalText[index];
                    }

                    return chars[
                        Math.floor(
                            Math.random() *
                            chars.length
                        )
                    ];

                })
                .join("");

                if(iteration >= finalText.length){

                    clearInterval(interval);

                }

                iteration += 0.05;

            },35);

        }
    });
}



// --- 9. Metrics Counter Animation ---
const counters = document.querySelectorAll('.counter');
const speed = 200; // سرعة العد (كلما قل الرقم كانت أسرع)

// استخدام Intersection Observer لتشغيل العد فقط عندما يرى المستخدم القسم
const observerOptions = {
    root: null,
    threshold: 0.5 // يبدأ العد عندما يظهر 50% من القسم في الشاشة
};

const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const counter = entry.target;
            const updateCount = () => {
                const target = +counter.getAttribute('data-target');
                const count = +counter.innerText;
                const inc = target / speed;

                if (count < target) {
                    counter.innerText = Math.ceil(count + inc);
                    setTimeout(updateCount, 15);
                } else {
                    counter.innerText = target;
                }
            };
            updateCount();
            observer.unobserve(counter); // تشغيلها مرة واحدة فقط
        }
    });
}, observerOptions);

if (!allowAmbientMotion) {
    counters.forEach(counter => {
        counter.innerText = counter.getAttribute('data-target');
    });
} else {
    counters.forEach(counter => {
        counterObserver.observe(counter);
    });
}