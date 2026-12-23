.PHONY: lint all install dev dev-reset hotswap build-dev build-prod build-js build-extension-prod e2e test test-unit test-integration check-deps upgrade-deps check-plugins

all: install build-prod

install:
	./.internal/install.sh

dev:
	./.internal/dev/run.sh

dev-reset:
	../.internal/dev/reset.sh

hotswap:
	../.internal/dev/hotswap.sh

build-dev: build-js
	../.internal/dev/build-extension.sh

build-prod: build-js build-extension-prod

build-js:
	./.internal/prod/build-js.sh

build-extension-prod:
	../.internal/prod/build-extension.sh

test:
	mvn clean verify

test-unit:
	mvn test

lint:
	cd .. && docker build --target lint -f account-dashboard/Dockerfile .

e2e:
	cd .. && ./.internal/ci/e2e.sh account-dashboard

test-integration:
	mvn test-compile failsafe:integration-test failsafe:verify

check-deps:
	mvn versions:display-dependency-updates -DprocessDependencyManagement=false -DshowVersionless=false

upgrade-deps:
	mvn versions:use-latest-versions -DgenerateBackupPoms=false

check-plugins:
	mvn versions:display-plugin-updates
