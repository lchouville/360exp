// js/viewer.js

export function initViewer(container, imagePath, THREE, OrbitControls, onNavigate) {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.001, 10);
    const fitFov = () => camera.aspect < 1 ? 90 : 75; // champ élargi en portrait
    camera.fov = fitFov();
    camera.updateProjectionMatrix();
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.95;
    // caméra quasi au centre de la sphère ; le zoom passe par le fov
    controls.minDistance = controls.maxDistance = 0.01;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = -0.4;
    controls.minPolarAngle = Math.PI / 4;
    controls.maxPolarAngle = (Math.PI * 3) / 4;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let hotspotPlanes = [];
    let sphereMesh, frameId;
    let debug = false;
    let destroyed = false;
    let downX = 0, downY = 0, pinch = 0;

    new THREE.TextureLoader().load(imagePath, texture => {
        if (destroyed) return texture.dispose();
        texture.colorSpace = THREE.SRGBColorSpace;
        const geometry = new THREE.SphereGeometry(1, 64, 64);
        geometry.scale(-1, 1, 1); // vue de l'intérieur sans effet miroir
        sphereMesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture }));
        scene.add(sphereMesh);
    }, undefined, err => console.error(err));

    function createHotspotPlane(hs) {
        const [a, b, c, d] = corners(hs);
        const geometry = new THREE.BufferGeometry().setFromPoints([a, b, c, a, c, d]);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.18, // assez visible pour être repéré sans survol
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.userData.hotspot = hs;
        return mesh;
    }

    function corners({ zone }) {
        return [zone.point1, zone.point2, zone.point3, zone.point4]
            .map(p => new THREE.Vector3(p.x, p.y, p.z));
    }

    // debug : contour des zones, et coordonnées des clics dans la console
    function setHotspots(hotspots, isDebug = false) {
        debug = isDebug;
        hotspotPlanes = hotspots.map(createHotspotPlane);
        scene.add(...hotspotPlanes);
        if (!debug) return;
        for (const hs of hotspots) {
            const outline = new THREE.BufferGeometry().setFromPoints(corners(hs));
            scene.add(new THREE.LineLoop(outline, new THREE.LineBasicMaterial({ color: 0x00ff00 })));
        }
    }

    function hotspotAt(event) {
        const rect = container.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        return raycaster.intersectObjects(hotspotPlanes)[0]?.object.userData.hotspot;
    }

    function onPointerDown(event) {
        downX = event.clientX;
        downY = event.clientY;
    }

    function onPointerMove(event) {
        const hs = hotspotAt(event);
        container.style.cursor = hs ? 'pointer' : 'grab';
        container.title = hs ? hs.label : '';
    }

    function onClick(event) {
        // un glissé pour tourner la vue n'est pas un clic
        if (Math.hypot(event.clientX - downX, event.clientY - downY) > 10) return;
        const hs = hotspotAt(event);
        if (hs) return onNavigate(hs.destination);
        if (debug && sphereMesh) console.log('Point cliqué :', raycaster.intersectObject(sphereMesh)[0]?.point);
    }

    function zoom(delta) {
        camera.fov = THREE.MathUtils.clamp(camera.fov + delta, 30, 90);
        camera.updateProjectionMatrix();
    }

    function onWheel(event) {
        zoom(event.deltaY * 0.05);
    }

    // pincement à deux doigts
    function onTouch(event) {
        if (event.touches.length !== 2) {
            pinch = 0;
            return;
        }
        const [a, b] = event.touches;
        const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (pinch) zoom((pinch - distance) * 0.15);
        pinch = distance;
    }

    function onResize() {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.fov = fitFov();
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    }

    const listeners = [
        [container, 'click', onClick],
        [container, 'pointerdown', onPointerDown],
        [container, 'pointermove', onPointerMove],
        [container, 'wheel', onWheel],
        [container, 'touchmove', onTouch],
        [container, 'touchend', onTouch],
        [window, 'resize', onResize]
    ];
    listeners.forEach(([target, type, fn]) => target.addEventListener(type, fn, { passive: true }));

    function animate() {
        frameId = requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    function setInitialRotation(theta, phi) {
        camera.position.setFromSphericalCoords(0.01, phi, Math.PI / 2 - theta);
        controls.update();
    }

    function destroy() {
        destroyed = true;
        cancelAnimationFrame(frameId);
        listeners.forEach(([target, type, fn]) => target.removeEventListener(type, fn));
        controls.dispose();
        sphereMesh?.material.map.dispose();
        scene.traverse(obj => {
            obj.geometry?.dispose();
            obj.material?.dispose();
        });
        renderer.dispose();
        renderer.forceContextLoss(); // le navigateur limite le nombre de contextes WebGL
        renderer.domElement.remove();
        container.title = '';
        container.style.cursor = '';
    }

    return { setHotspots, setInitialRotation, destroy };
}
