#!/usr/bin/env bash

echo "Copying themes"

mkdir -p "./dist/keycloak-ros-theme"
cp -r src/keycloak/* "./dist/keycloak-ros-theme"
