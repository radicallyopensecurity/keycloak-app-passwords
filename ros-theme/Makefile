.PHONY: all build clean copy merge package watch dev dev-reset

all: build package
build: clean copy merge

dev:
	./.internal/dev/run.sh

dev-reset:
	../.internal/dev/reset.sh

clean:
	./.internal/build/clean.sh

copy:
	./.internal/build/copy.sh

merge:
	./.internal/build/merge.sh

watch:
	./.internal/build/watch.sh

package:
	./.internal/build/package.sh
