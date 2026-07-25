.PHONY: demo serve test check smoke searxng docker clean

demo:
	node src/cli.mjs demo

serve:
	node src/cli.mjs serve

test:
	npm test

check:
	npm run check

smoke:
	npm run smoke

searxng:
	docker compose up -d searxng

docker:
	docker compose up --build

clean:
	rm -rf .icpscout node_modules coverage
