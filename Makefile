# Runs the app against a backend on this machine. Run `make` to list the commands.
# `npm start` still uses the backend address in .env.
.DEFAULT_GOAL := help
.PHONY: help setup web ios android phone test check

PORT ?= 8000
# This machine's address on the local network; on macOS, en0 is normally Wi-Fi.
LAN_IP = $(shell ipconfig getifaddr en0)

help: ## List the commands
	@awk -F ':.*## ' '/^[a-z-]+:.*## / {printf "  make %-8s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup: node_modules/.package-lock.json ## Install dependencies

node_modules/.package-lock.json: package.json package-lock.json
	npm ci
	@touch $@

# $(call start,<backend host as the app sees it>,<as this machine sees it>,<expo flags>,<command that starts the backend>)
define start
	@test -f .env || { echo "Create .env first. README.md lists what it needs."; exit 1; }
	@curl --silent --fail --max-time 3 --output /dev/null http://$(2):$(PORT)/health || \
		{ echo "No backend at http://$(2):$(PORT). In nutra-backend, run: $(4)"; exit 1; }
	EXPO_PUBLIC_ADDRESS=http://$(1):$(PORT) npx expo start $(3)
endef

web: setup ## Open the app in a browser
	$(call start,127.0.0.1,127.0.0.1,--web,make run)

ios: setup ## Open the app in the iOS simulator
	$(call start,127.0.0.1,127.0.0.1,--ios,make run)

android: setup ## Open the app in the Android emulator
	$(call start,10.0.2.2,127.0.0.1,--android,make run)

phone: setup ## Show a QR code for a phone on the same Wi-Fi
	$(call start,$(LAN_IP),$(LAN_IP),--lan,make run HOST=0.0.0.0)

test: setup ## Run the tests
	npm test

check: setup ## Run type checks, lint and tests, as CI does
	npm run check
