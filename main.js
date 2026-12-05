// main.js

import * as THREE from './lib/three.module.js';
import { OrbitControls } from './lib/OrbitControls.js';
import { initViewer } from './js/viewer.js';

fetch('./data/house.json')
    .then(res => res.json())
    .then(scenes => {
        const container = document.getElementById('container3D');
        let viewer = null;

        function loadScene(imagePath, from) {
            const config = scenes[imagePath];
            if (!config) return console.error("Scène non trouvée :", imagePath);

            viewer?.destroy();
            viewer = initViewer(container, imagePath, THREE, OrbitControls, dest => loadScene(dest, imagePath));
            viewer.setHotspots(config.hotspots ?? [], config.debug);

            // on arrive dos au passage qui ramène d'où l'on vient
            const back = config.hotspots?.find(h => h.destination === from);
            if (back) {
                const points = Object.values(back.zone);
                const sum = axis => points.reduce((total, p) => total + p[axis], 0);
                // la caméra est du côté du passage, donc elle regarde à l'opposé
                viewer.setInitialRotation(Math.atan2(sum('z'), sum('x')), Math.PI / 2);
            } else if (config.initialRotation) {
                viewer.setInitialRotation(config.initialRotation.theta, config.initialRotation.phi);
            }
        }

        loadScene(Object.keys(scenes)[0]);
    })
    .catch(err => console.error("Erreur chargement house.json :", err));
