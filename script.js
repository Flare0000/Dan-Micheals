document.addEventListener('DOMContentLoaded', () => {

    // Initial reveals
    setTimeout(() => {
        const navbar = document.querySelector('.navbar');
        if (navbar) navbar.style.opacity = '1';
    }, 100);

    // Mobile Menu Toggle
    const menuToggle = document.getElementById('menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link, .mobile-cta');

    function openMenu() {
        menuToggle.classList.add('open');
        mobileMenu.classList.add('open');
        mobileMenu.setAttribute('aria-hidden', 'false');
        menuToggle.setAttribute('aria-expanded', 'true');
        document.body.classList.add('menu-open');
    }

    function closeMenu() {
        menuToggle.classList.remove('open');
        mobileMenu.classList.remove('open');
        mobileMenu.setAttribute('aria-hidden', 'true');
        menuToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('menu-open');
    }

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            mobileMenu.classList.contains('open') ? closeMenu() : openMenu();
        });
    }
    mobileLinks.forEach(link => link.addEventListener('click', closeMenu));

    // Navbar Scroll Effect
    const navbar = document.querySelector('.navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) navbar.classList.add('scrolled');
        else navbar.classList.remove('scrolled');
    });

    // Intersection Observer for fade-up animations
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) entry.target.classList.add('visible');
        });
    }, { threshold: 0.15 });

    document.querySelectorAll('.fade-up').forEach(el => observer.observe(el));


    // === THREE.JS 3D LUXURY ARCHITECTURAL SCENES ===
    const scenes = [];
    const clock = new THREE.Clock();
    
    // Performance cap
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
    const DPR = isMobile ? 1 : Math.min(window.devicePixelRatio, 1.5);

    // Shared Materials
    const matConcrete = new THREE.MeshStandardMaterial({ 
        roughness: 0.8, 
        metalness: 0.1 
    });
    
    const matGlass = new THREE.MeshPhysicalMaterial({
        metalness: 0.1,
        roughness: 0.1,
        transmission: 0.9, // glass-like
        ior: 1.5,
        transparent: true
    });

    const matHighlight = new THREE.MeshBasicMaterial({ color: 0xb19576 }); // Luxury gold/sand accent
    const lineHighlight = new THREE.LineBasicMaterial({ color: 0xb19576, transparent: true, opacity: 0.4 });

    // === THEME TOGGLE LOGIC ===
    const themeToggle = document.getElementById('theme-toggle');
    
    function updateThreeJSColors(theme) {
        const isDark = theme === 'dark';
        
        const fogColor = isDark ? 0x060608 : 0xfcfcfc;
        const concreteColor = isDark ? 0x1a1a20 : 0xfcfcfc; 
        const glassColor = isDark ? 0x333333 : 0xeeeeee;
        const glassOpacity = isDark ? 0.3 : 0.8;
        const hemiSky = isDark ? 0x444455 : 0xffffff;
        const hemiGround = isDark ? 0x060608 : 0xe0e0e0;
        const hemiIntensity = isDark ? 0.5 : 1.2;
        const dirIntensity = isDark ? 0.4 : 0.8;

        matConcrete.color.setHex(concreteColor);
        matGlass.color.setHex(glassColor);
        matGlass.opacity = glassOpacity;

        scenes.forEach(s => {
            if (s.scene.fog) s.scene.fog.color.setHex(fogColor);
            
            s.scene.children.forEach(child => {
                if (child.isHemisphereLight) {
                    child.color.setHex(hemiSky);
                    child.groundColor.setHex(hemiGround);
                    child.intensity = hemiIntensity;
                } else if (child.isDirectionalLight) {
                    child.intensity = dirIntensity;
                }
            });
        });
    }

    function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        updateThreeJSColors(theme);
    }
    
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        setTheme(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        setTheme('dark');
    } else {
        setTheme('light');
    }

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            setTheme(currentTheme === 'dark' ? 'light' : 'dark');
        });
    }

    function createSceneSetup(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return null;

        const scene = new THREE.Scene();
        // Light neutral fog to blend into the white/off-white background
        scene.fog = new THREE.FogExp2(0xfcfcfc, 0.015); 

        const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 1, 1000);
        camera.position.z = 20;

        const renderer = new THREE.WebGLRenderer({ 
            alpha: true, 
            antialias: !isMobile,
            powerPreference: 'high-performance'
        });
        
        // Soft daylight environment
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe0e0e0, 1.2);
        scene.add(hemiLight);
        
        const dirLight = new THREE.DirectionalLight(0xffffee, 0.8);
        dirLight.position.set(5, 10, 7);
        scene.add(dirLight);

        renderer.setPixelRatio(DPR); 
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setClearColor(0x000000, 0); // Transparent to blend with CSS backgrounds
        container.appendChild(renderer.domElement);

        const sceneData = {
            id: containerId,
            container,
            scene,
            camera,
            renderer,
            isVisible: false,
            update: () => {}, 
            resize: () => {
                camera.aspect = container.clientWidth / container.clientHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(container.clientWidth, container.clientHeight);
            }
        };

        scenes.push(sceneData);
        return sceneData;
    }

    // Helper to build a procedural skyscraper
    function buildBuilding(height, width, depth, addGlass = true) {
        const group = new THREE.Group();
        const geom = new THREE.BoxGeometry(width, height, depth);
        const mesh = new THREE.Mesh(geom, matConcrete);
        mesh.position.y = height / 2;
        group.add(mesh);

        if (addGlass) {
            const glassGeom = new THREE.BoxGeometry(width + 0.1, height - 1, depth + 0.1);
            const glass = new THREE.Mesh(glassGeom, matGlass);
            glass.position.y = height / 2;
            group.add(glass);
        }
        return group;
    }

    // 1. Hero Scene: Cinematic Luxury Skyline
    const setupHero = () => {
        const s = createSceneSetup('canvas-hero');
        if (!s) return;
        s.camera.position.z = 45;
        s.camera.position.y = 8;
        s.camera.lookAt(0,5,0);

        const group = new THREE.Group();
        s.scene.add(group);

        const numBuildings = isMobile ? 15 : 30;
        const buildings = [];
        
        for (let i = 0; i < numBuildings; i++) {
            const h = Math.random() * 18 + 5;
            const w = Math.random() * 2 + 1.5;
            const d = Math.random() * 2 + 1.5;
            
            const building = buildBuilding(h, w, d, Math.random() > 0.4);
            building.position.set((Math.random() - 0.5) * 45, -5, (Math.random() - 0.5) * 45);
            
            group.add(building);
            buildings.push(building);
        }

        // Connection lines (AI network layer)
        const lineNodes = buildings.slice(0, 8); // connect just the tallest/first 8
        const points = lineNodes.map(b => new THREE.Vector3(b.position.x, b.children[0].geometry.parameters.height - 4, b.position.z));
        const lineGeom = new THREE.BufferGeometry().setFromPoints(points);
        const networkMesh = new THREE.Line(lineGeom, lineHighlight);
        group.add(networkMesh);

        // Mouse Parallax
        let mouseX = 0;
        let targetX = 0;
        if(!isMobile) {
            document.addEventListener('mousemove', (e) => {
                targetX = (e.clientX / window.innerWidth) * 2 - 1;
            });
        }

        s.update = (time) => {
            mouseX += (targetX - mouseX) * 0.05;
            group.rotation.y = time * 0.03 + (mouseX * 0.15);
            s.camera.position.y = 8 + Math.sin(time*0.5) * 1.5; // gentle camera drift
        };
    };



    // Initialize all carefully so we don't crash
    if (typeof THREE !== 'undefined') {
        setupHero();

        // Scene Visibility Observer (Performance Optimization)
        const sceneObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const sceneObj = scenes.find(s => s.id === entry.target.id);
                if (sceneObj) {
                    sceneObj.isVisible = entry.isIntersecting;
                }
            });
        }, { rootMargin: '100px' });

        scenes.forEach(s => {
            if(s.container) sceneObserver.observe(s.container);
        });

        // Handle Resize
        window.addEventListener('resize', () => {
            scenes.forEach(s => s.resize());
        }, { passive: true });

        // Global Render Loop
        function animate() {
            requestAnimationFrame(animate);
            const time = clock.getElapsedTime();

            scenes.forEach(s => {
                if (s.isVisible) {
                    s.update(time);
                    s.renderer.render(s.scene, s.camera);
                }
            });
        }

        animate();
    }
});
