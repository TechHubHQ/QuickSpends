.DEFAULT_GOAL := help
.PHONY: help mobile-install mobile-start mobile-start-dev mobile-tunnel mobile-android mobile-ios mobile-web mobile-lint mobile-build-android-preview mobile-build-android-production mobile-build-android-dev server-run server-test server-build server-tidy

NPM ?= npm
GO ?= go

ifeq ($(OS),Windows_NT)
NPM := npm.cmd
endif

help:
	@echo "Mobile: make mobile-install mobile-start mobile-android mobile-ios mobile-web mobile-lint"
	@echo "Server: make server-run server-test server-build server-tidy"

mobile-install:
	cd mobile && $(NPM) ci

mobile-start:
	cd mobile && $(NPM) run start

mobile-start-dev:
	cd mobile && $(NPM) run start:dev

mobile-tunnel:
	cd mobile && $(NPM) run start:tunnel

mobile-android:
	cd mobile && $(NPM) run android

mobile-ios:
	cd mobile && $(NPM) run ios

mobile-web:
	cd mobile && $(NPM) run web

mobile-lint:
	cd mobile && $(NPM) run lint

mobile-build-android-preview:
	cd mobile && $(NPM) run build:android:preview

mobile-build-android-production:
	cd mobile && $(NPM) run build:android:production

mobile-build-android-dev:
	cd mobile && $(NPM) run build:android:dev

server-run:
	cd backend && $(GO) run ./cmd/api

server-test:
	cd backend && $(GO) test ./...

server-build:
	cd backend && $(GO) build ./...

server-tidy:
	cd backend && $(GO) mod tidy
