#!/usr/bin/env bash

mvn clean install -DskipTests
(cd js; npm install)
