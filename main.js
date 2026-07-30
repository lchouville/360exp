// main.js

import * as THREE from './lib/three.module.js';
import { OrbitControls } from './lib/OrbitControls.js';
import { initViewer } from './js/viewer.js';

fetch('./data/house.json')
    .then(res => res.json())
    .then(SceneData => {
        const container = document.getElementById('container3D');
        if (!container) return console.error("Conteneur #container3D introuvable");

        let currentImage = Object.keys(SceneData)[0];
        let viewer = null;

        function loadScene(imagePath) {
            const sceneConfig = SceneData[imagePath];
            if (!sceneConfig) {
                console.error("Scène non trouvée :", imagePath);
                return;
            }

            if (viewer) {
                // Nettoyage optionnel (non implémenté ici, mais safe)
            }

            viewer = initViewer(container, imagePath, THREE, OrbitControls, (dest) => {
                if (SceneData[dest]) {
                    console.log("Navigation vers :", dest);
                    currentImage = dest;
                    loadScene(dest);
                } else {
                    console.warn("Scène de destination non trouvée :", dest);
                }
            });

            // Mettre à jour les hotspots (en 3D)
            if (sceneConfig.hotspots) {
                const handlePointClick = (clickData) => {
                    console.log("Clic sur la sphère (hors hotspot) :", clickData);
                };

                viewer.updateHotspots(
                    sceneConfig.hotspots,
                    sceneConfig.debug || false,
                    handlePointClick,
                    SceneData,
                    imagePath
                );
            }

            // Rotation initiale
            if (sceneConfig.initialRotation) {
                viewer.setInitialRotation(
                    sceneConfig.initialRotation.theta,
                    sceneConfig.initialRotation.phi
                );
            }
        }

        loadScene(currentImage);
    })
    .catch(err => console.error("Erreur chargement house.json :", err));