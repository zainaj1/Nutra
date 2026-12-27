# Runs the app against a backend on this machine. Run `make` to list the commands.
# `npm start` still uses the backend address in .env.
.DEFAULT_GOAL := help
.PHONY: help setup web ios ios-open ios-check android phone phone-app test check

PORT ?= 8000
# This machine's address on the local network; on macOS, en0 is normally Wi-Fi.
LAN_IP = $(shell ipconfig getifaddr en0)

# The Ruby that comes with macOS is too old for CocoaPods.
RUBY_BIN = $(shell brew --prefix ruby)/bin
export BUNDLE_PATH = vendor/bundle

help: ## List the commands
	@awk -F ':.*## ' '/^[a-z-]+:.*## / {printf "  make %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup: node_modules/.package-lock.json ## Install dependencies

node_modules/.package-lock.json: package.json package-lock.json
	npm ci
	@touch $@

vendor/bundle: Gemfile Gemfile.lock
	@test -x $(RUBY_BIN)/bundle || { echo "Install Ruby first: brew install ruby"; exit 1; }
	PATH="$(RUBY_BIN):$$PATH" bundle install
	@touch $@

# $(call start,<backend host as the app sees it>,<as this machine sees it>,<expo command>,<command that starts the backend>)
define start
	@test -f .env || { echo "Create .env first. README.md lists what it needs."; exit 1; }
	@curl --silent --fail --max-time 3 --output /dev/null http://$(2):$(PORT)/health || \
		{ echo "No backend at http://$(2):$(PORT). In nutra-backend, run: $(4)"; exit 1; }
	EXPO_PUBLIC_ADDRESS=http://$(1):$(PORT) $(3)
endef

web: setup ## Open the app in a browser
	$(call start,127.0.0.1,127.0.0.1,npx expo start --web,make run)

# Builds the native app: Clerk's native parts do not run in Expo Go. The first build is slow, later ones are not.
ios: setup vendor/bundle ## Build and open the app on an iPhone 17 simulator (IOS_SIMULATOR="..." for another)
	$(call start,127.0.0.1,127.0.0.1,PATH="$(RUBY_BIN):$$PATH" bundle exec npx expo run:ios --device "$$(node scripts/ios/simulator.mjs)",make run)

# Closes the app first: one left hanging by a failed launch ignores the link that opens it.
ios-open: setup ## Open the app that `make ios` last built, without building it again
	@xcrun simctl terminate "$$(node scripts/ios/simulator.mjs)" com.zain-aj1.nutra 2>/dev/null || true
	$(call start,127.0.0.1,127.0.0.1,npx expo start --dev-client --ios,make run)

ios-check: setup ## Open the main screens on that simulator with fake data, and save screenshots/ios
	npm run check:ios

android: setup ## Open the app in the Android emulator
	$(call start,10.0.2.2,127.0.0.1,npx expo start --android,make run)

phone: setup ## Show a QR code for a phone on the same Wi-Fi
	$(call start,$(LAN_IP),$(LAN_IP),npx expo start --lan,make run HOST=0.0.0.0)

# The release version, as in the App Store: it keeps working without the cable or this machine's Metro. The backend's
# address is fixed when building: the one in .env, or ADDRESS="http://..." for a backend on the same Wi-Fi.
phone-app: setup vendor/bundle ## Build the app and install it on an iPhone connected by cable
	@test -f .env || { echo "Create .env first. README.md lists what it needs."; exit 1; }
	$(if $(ADDRESS),EXPO_PUBLIC_ADDRESS=$(ADDRESS)) PATH="$(RUBY_BIN):$$PATH" bundle exec npx expo run:ios --device $(IPHONE) --configuration Release --no-bundler

test: setup ## Run the tests
	npm test

check: setup ## Run type checks, lint and tests, as CI does
	npm run check
