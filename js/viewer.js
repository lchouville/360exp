// js/viewer360.js

/**
 * Initialise et démarre le visualiseur d'image 360°.
 * @param {HTMLElement} container - L'élément DOM dans lequel afficher la scène.
 * @param {string} imagePath - Le chemin vers l'image 360°.
 * @param {Object} THREE_LIB - L'objet THREE importé.
 * @param {Function} OrbitControls_LIB - La classe OrbitControls importée.
 * @param {Function} [onPointClickCallback] - Fonction optionnelle appelée quand l'utilisateur clique sur la sphère, reçoit les coordonnées {x, y, z}.
 */
export function initViewer360(container, imagePath, THREE_LIB, OrbitControls_LIB, onPointClickCallback) {
    let scene, camera, renderer, controls, raycaster, mouse;
    let sphereMesh; // Référence au mesh de la sphère 360°

    function init() {
        scene = new THREE_LIB.Scene();
        camera = new THREE_LIB.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
        camera.position.set(0, 0, 0);

        renderer = new THREE_LIB.WebGLRenderer({ antialias: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(renderer.domElement);

        // Initialisation du Raycaster et du vecteur pour la position de la souris
        raycaster = new THREE_LIB.Raycaster();
        mouse = new THREE_LIB.Vector2();

        const textureLoader = new THREE_LIB.TextureLoader();
        textureLoader.load(
            imagePath,
            (texture) => {
                setupSphere(texture);
            },
            undefined,
            (err) => {
                console.error('Erreur lors du chargement de l\'image 360°:', err);
            }
        );

        controls = new OrbitControls_LIB(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.95;
        controls.screenSpacePanning = false;
        controls.minDistance = 1;
        controls.maxDistance = 10;
        controls.minPolarAngle = Math.PI / 4;
        controls.maxPolarAngle = (Math.PI * 3) / 4;

        // --- AJOUT DE LA GESTION DU CLIC ---
        container.addEventListener('click', onMouseClick, false);

        window.addEventListener('resize', onWindowResize, false);

        animate();
    }

    function setupSphere(texture) {
        const geometry = new THREE_LIB.SphereGeometry(1, 64, 64); // Même rayon que dans le raycast
        const material = new THREE_LIB.MeshBasicMaterial({
            map: texture,
            side: THREE_LIB.BackSide
        });

        sphereMesh = new THREE_LIB.Mesh(geometry, material);
        scene.add(sphereMesh);
    }

    // Fonction appelée lors d'un clic sur le conteneur
    function onMouseClick(event) {
        if (!sphereMesh) return; // Attends que la sphère soit chargée

        // Normalise les coordonnées du clic dans l'espace [-1, 1] pour Three.js
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;

        // Met à jour le rayon du Raycaster en fonction de la caméra et de la position de la souris
        raycaster.setFromCamera(mouse, camera);

        // Calcule les intersections entre le rayon et les objets de la scène
        // On cible spécifiquement la sphère 360°
        const intersects = raycaster.intersectObject(sphereMesh);

        if (intersects.length > 0) {
            // Récupère le point d'intersection en coordonnées 3D
            const point3D = intersects[0].point;
            console.log("Point cliqué en 3D:", point3D);

            // Appelle la fonction de callback si elle est fournie
            if (onPointClickCallback && typeof onPointClickCallback === 'function') {
                // On envoie les coordonnées x, y, z du point cliqué
                onPointClickCallback(point3D.x, point3D.y, point3D.z);
            }
        }
    }


    function onWindowResize() {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    }

    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }

    init();
}