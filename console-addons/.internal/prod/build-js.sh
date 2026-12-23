#!/usr/bin/env bash

set -e

(cd ../console-addons-js; npm run build)
(cd js; npm run build)
