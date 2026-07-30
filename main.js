// js/main.js (Mis à jour pour utiliser la nouvelle version de viewer.js)

import * as THREE from '../lib/three.module.js';
window.THREE = THREE;
import { OrbitControls } from '../lib/OrbitControls.js';
import { initViewer360 } from './js/viewer.js'; // Assurez-vous que le nom du fichier est correct
import { SceneData } from './js/navigation.js'; // Importation des données de navigation

let currentViewerCleanup = null;

document.addEventListener('DOMContentLoaded', () => {
    console.log("Application 360° démarrée avec navigation et interaction.");

    const container3D = document.getElementById('container3D');
    if (!container3D) {
        console.error("Élément #container3D introuvable dans le DOM.");
        return;
    }

    const initialImagePath = './assets/facade_maison.png'; // Image de départ

    const handlePointClick = (x, y, z) => {
        console.log(`Clic sur la sphère : x=${x.toFixed(2)}, y=${y.toFixed(2)}, z=${z.toFixed(2)}`);
    };

    const handleNavigate = (newImagePath) => {
        console.log("Chargement de la nouvelle image:", newImagePath);

        if (!SceneData[newImagePath]) {
             console.error(`Données de scène non trouvées pour : ${newImagePath}`);
             return;
        }

        if (currentViewerCleanup && typeof currentViewerCleanup === 'function') {
            currentViewerCleanup();
        }

        const newSceneInfo = SceneData[newImagePath];

        currentViewerCleanup = initViewer360(
            container3D,
            newImagePath,
            THREE,
            OrbitControls,
            handlePointClick,
            newSceneInfo.hotspots, // Passe les hotspots spécifiques
            handleNavigate // Passe la fonction de navigation
        ).cleanupScene;
    };

    const initialSceneInfo = SceneData[initialImagePath];
    if (initialSceneInfo) {
        currentViewerCleanup = initViewer360(
            container3D,
            initialImagePath,
            THREE,
            OrbitControls,
            handlePointClick,
            initialSceneInfo.hotspots, // Passe les hotspots initiaux
            handleNavigate
        ).cleanupScene;
    } else {
        console.error(`Données de scène non trouvées pour l'image initiale : ${initialImagePath}`);
    }
});