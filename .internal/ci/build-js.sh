#!/usr/bin/env bash

set -e

(cd console-addons-js; npm ci; npm run build)
(cd console-addons/js; npm ci; npm run build)
(cd app-passwords/js; npm ci; npm run build)
(cd account-dashboard/js; npm ci; npm run build)
(cd addon-template/js; npm ci; npm run build)
