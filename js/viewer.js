// js/viewer.js

export function initViewer(container, imagePath, THREE_LIB, OrbitControls_LIB, onNavigate) {
    let scene, camera, renderer, controls, raycaster, mouse;
    let sphereMesh;

    // --- Éléments locaux ---
    let hotspotPlanes = []; // meshes 3D des hotspots
    let debugGroup = null;
    let currentHotspots = [];
    let onPointClickCallback = null;

    function init() {
        scene = new THREE_LIB.Scene();
        camera = new THREE_LIB.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
        camera.position.set(0, 0, 0);

        renderer = new THREE_LIB.WebGLRenderer({ antialias: true });
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(window.devicePixelRatio);
        container.appendChild(renderer.domElement);

        raycaster = new THREE_LIB.Raycaster();
        mouse = new THREE_LIB.Vector2();

        const textureLoader = new THREE_LIB.TextureLoader();
        textureLoader.load(imagePath, setupSphere, undefined, err => console.error(err));

        controls = new OrbitControls_LIB(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.95;
        controls.screenSpacePanning = false;
        controls.minDistance = 1;
        controls.maxDistance = 10;
        controls.minPolarAngle = Math.PI / 4;
        controls.maxPolarAngle = (Math.PI * 3) / 4;

        container.addEventListener('click', onMouseClick, false);
        window.addEventListener('resize', onResize);
        animate();
    }

    function setupSphere(texture) {
        const geometry = new THREE_LIB.SphereGeometry(1, 64, 64);
        const material = new THREE_LIB.MeshBasicMaterial({ map: texture, side: THREE_LIB.BackSide });
        sphereMesh = new THREE_LIB.Mesh(geometry, material);
        scene.add(sphereMesh);
    }

    // === CRÉER UN RECTANGLE 3D POUR UN HOTSPOT ===
    function createHotspotPlane(hs) {
        const { zone } = hs;
        const points = [
            new THREE_LIB.Vector3(zone.point1.x, zone.point1.y, zone.point1.z),
            new THREE_LIB.Vector3(zone.point2.x, zone.point2.y, zone.point2.z),
            new THREE_LIB.Vector3(zone.point3.x, zone.point3.y, zone.point3.z),
            new THREE_LIB.Vector3(zone.point4.x, zone.point4.y, zone.point4.z)
        ];

        // Créer un quad manuel avec 2 triangles
        const geometry = new THREE_LIB.BufferGeometry();
        const positions = new Float32Array([
            points[0].x, points[0].y, points[0].z,
            points[1].x, points[1].y, points[1].z,
            points[2].x, points[2].y, points[2].z,

            points[0].x, points[0].y, points[0].z,
            points[2].x, points[2].y, points[2].z,
            points[3].x, points[3].y, points[3].z
        ]);
        geometry.setAttribute('position', new THREE_LIB.BufferAttribute(positions, 3));

        const material = new THREE_LIB.MeshBasicMaterial({
            color: 0x000000,
            transparent: true,
            opacity: 0.5,
            side: THREE_LIB.DoubleSide,
            depthWrite: false
        });

        const mesh = new THREE_LIB.Mesh(geometry, material);
        mesh.userData = { type: 'hotspot', hotspot: hs };

        return mesh;
    }

    // === FONCTION PUBLIQUE : MET À JOUR LES HOTSPOTS ===
    function updateHotspots(hotspotsList, debug = false, onPointClickCb = null) {
        onPointClickCallback = onPointClickCb;
        currentHotspots = hotspotsList;

        // Nettoyer
        hotspotPlanes.forEach(p => scene.remove(p));
        hotspotPlanes = [];

        // Créer
        hotspotsList.forEach(hs => {
            const plane = createHotspotPlane(hs);
            scene.add(plane);
            hotspotPlanes.push(plane);
        });

        // Debug
        if (debug && !debugGroup) {
            debugGroup = new THREE_LIB.Group();
            scene.add(debugGroup);

            hotspotsList.forEach(hs => {
                const pts = [hs.zone.point1, hs.zone.point2, hs.zone.point3, hs.zone.point4];
                pts.forEach(p => {
                    const g = new THREE_LIB.SphereGeometry(0.01, 16, 16);
                    const m = new THREE_LIB.MeshBasicMaterial({ color: 0xff0000 });
                    const mesh = new THREE_LIB.Mesh(g, m);
                    mesh.position.set(p.x, p.y, p.z);
                    debugGroup.add(mesh);
                });

                const lineGeom = new THREE_LIB.BufferGeometry().setFromPoints(
                    pts.concat([pts[0]]).map(p => new THREE_LIB.Vector3(p.x, p.y, p.z))
                );
                const lineMat = new THREE_LIB.LineBasicMaterial({ color: 0x00ff00 });
                const line = new THREE_LIB.Line(lineGeom, lineMat);
                debugGroup.add(line);
            });
        }
    }

    // === GESTION DU CLIC ===
    function onMouseClick(event) {
        const rect = container.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);

        // 1. Intersection avec les hotspots 3D
        const hotspotIntersects = raycaster.intersectObjects(hotspotPlanes);
        if (hotspotIntersects.length > 0) {
            const hit = hotspotIntersects[0];
            const hs = hit.object.userData.hotspot; // ✅ Correction : .hotspot, pas .hotspotData

            if (hs && hs.label) {
                console.log(`✅ HOTSPOT CLIQUÉ : "${hs.label}"`);
                if (onNavigate && typeof onNavigate === 'function') {
                    onNavigate(hs.destination);
                }
            } else {
                console.warn("Hotspot invalide : hs.label manquant", hs);
            }
            return;
        }

        // 2. Intersection avec la sphère
        const sphereIntersects = raycaster.intersectObject(sphereMesh);
        if (sphereIntersects.length > 0) {
            const point3D = sphereIntersects[0].point;
            const pos = camera.position.clone();
            const radius = pos.length();
            const phi = Math.acos(pos.y / radius);
            const theta = Math.atan2(pos.z, pos.x);

            const clickData = {
                x: point3D.x, y: point3D.y, z: point3D.z,
                cameraTheta: theta, cameraPhi: phi, cameraRadius: radius,
                isHotspot: false, hotspotId: null, hotspotLabel: null, hotspotDestination: null
            };

            if (onPointClickCallback && typeof onPointClickCallback === 'function') {
                onPointClickCallback(clickData);
            }
        }
    }

    function onResize() {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    }

    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }

    // --- Fonction publique pour caméra ---
    function setInitialRotation(theta, phi) {
        camera.position.set(0, 0, 0);
        const r = 1;
        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.cos(phi);
        const z = r * Math.sin(phi) * Math.sin(theta);
        camera.position.set(x, y, z);
        camera.lookAt(0, 0, 0);
        controls.update();
    }

    init();
    return { updateHotspots, setInitialRotation };
}