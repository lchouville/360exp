#!/bin/bash

# download_deps.sh

set -e # Arrête le script en cas d'erreur

echo "Téléchargement des dépendances..."

# Dossier de destination pour les bibliothèques
LIB_DIR="./lib"

# Crée le dossier s'il n'existe pas
mkdir -p $LIB_DIR

# Version de Three.js à télécharger (mettez à jour selon vos besoins)
THREE_VERSION="0.168.0" # Utilisez une version récente connue
THREE_URL="https://cdn.jsdelivr.net/npm/three@$THREE_VERSION/build/three.module.js"
# THREE_MAP_URL="https://cdn.jsdelivr.net/npm/three@$THREE_VERSION/build/three.module.js.map" # Optionnel

# Télécharge Three.js
echo "Téléchargement de Three.js ($THREE_VERSION)..."
curl -L $THREE_URL -o "$LIB_DIR/three.module.js"
# curl -L $THREE_MAP_URL -o "$LIB_DIR/three.module.js.map" # Décommentez si vous voulez le fichier .map

# Télécharge OrbitControls.js (assurez-vous que le numéro de version correspond)
ORBIT_CONTROLS_URL="https://cdn.jsdelivr.net/npm/three@$THREE_VERSION/examples/jsm/controls/OrbitControls.js"
echo "Téléchargement de OrbitControls.js..."
curl -L $ORBIT_CONTROLS_URL -o "$LIB_DIR/OrbitControls.js"

echo "Installation terminée. Les fichiers sont dans le dossier '$LIB_DIR'."