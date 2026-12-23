#!/usr/bin/env bash

(cd ../console-addons-js; npm install)
(cd js; npm install)
mvn clean install -DskipTests
