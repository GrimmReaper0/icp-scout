# Research Use Cases

ICP Scout is most often shown as a sales prospecting tool, but its evidence-first company discovery works for any research question that can be answered from public first-party web data. This page collects worked examples for non-sales research.

Each example includes:

- A plain-language research question
- A ready-to-run config file from [`examples/`](../examples)
- The command to run it
- The expected output shape
- Tips on interpreting the results responsibly

---

## 1. Competitive landscape analysis

**Research question:** Which direct-to-consumer coffee brands in the United States use Shopify and publicly position themselves around sustainability?

**Config:** [`examples/competitive-landscape.json`](../examples/competitive-landscape.json)

**Run:**

```bash
node src/cli.mjs discover \
  "direct-to-consumer coffee brands in the United States using Shopify with sustainability messaging" \
  --config examples/competitive-landscape.json
```

**What the config does:**

- Requires the matched domain to show evidence of **Shopify**
- Excludes agencies, marketplaces, directories, and news aggregators
- Looks for explicit sustainability terms such as *organic*, *fair trade*, *carbon neutral*, and *regenerative*
- Prefers companies that mention a US location

**Expected output shape:**

A run JSON with `stats` and `leads`. Each lead contains:

- `company`, `domain`, `description`
- `technologies` array, where at least one entry is `Shopify` with a source URL
- `locations` with US evidence
- `reasons` explaining the score
- `evidence` array citing the public pages where sustainability and technology claims were found

Example interpretation:

| Score | What it usually means |
|---|---|
| 80–100 | DTC coffee brand on Shopify with clear US presence and multiple sustainability signals |
| 50–79  | Shopify site with some coffee or sustainability evidence, but weaker on one dimension |
| < 50   | May be a supplier, aggregator, or brand without public sustainability claims |

---

## 2. Market research

**Research question:** How many independent craft breweries in Germany have a public web presence with direct ordering or subscription evidence?

**Config:** [`examples/market-research.json`](../examples/market-research.json)

**Run:**

```bash
node src/cli.mjs discover \
  "independent craft breweries in Germany with online shop or subscription" \
  --config examples/market-research.json
```

**What the config does:**

- Targets *craft brewery*, *brauerei*, and *independent brewery* language
- Requires evidence of Germany as a location
- Looks for direct-to-consumer signals: **Shopify**, **WooCommerce**, or subscription terms
- Excludes multi-brand retailers, beer delivery apps, and event directories

**Expected output shape:**

The run JSON reports `stats.discovered`, `stats.scanned`, and `stats.qualified`. Each qualified lead includes:

- `locations` array with German city or country evidence
- `technologies` array showing the ecommerce platform detected
- `description` and `evidence` entries tied to the About, Shop, or Subscription pages

Because this is market sizing rather than lead generation, set `minScore` lower than a sales use case so you can review the long tail manually.

---

## 3. Academic research

**Research question:** Which non-profit organizations working on open-access climate data publish their datasets, tools, and team information on their own websites?

**Config:** [`examples/academic-research.json`](../examples/academic-research.json)

**Run:**

```bash
node src/cli.mjs discover \
  "non-profit organizations publishing open-access climate datasets and tools" \
  --config examples/academic-research.json
```

**What the config does:**

- Prioritizes organizations that mention datasets, open data, APIs, or GitHub repositories
- Excludes for-profit climate analytics vendors and news sites
- Rewards contactable teams with public About / Team pages
- Does not require a specific technology stack, so research institutes using custom sites are not filtered out

**Expected output shape:**

Each lead includes:

- `description` summarizing the organization’s mission
- `socials` such as GitHub or Twitter/X when publicly listed
- `evidence` entries pointing to dataset, API, or repository pages
- `pagesScanned` listing which public pages were inspected

For academic work, the `evidence` and `sourceUrl` fields are especially useful: they let you cite the exact public page where a claim was found.

---

## Using these examples responsibly

1. **Respect robots.txt and crawl limits.** The example configs keep `maxPages` small and `respectRobots` enabled.
2. **Do not contact organizations at scale.** These configs are designed for research, not outreach.
3. **Verify facts before citing.** ICP Scout preserves evidence URLs so you can open the original page and confirm the claim.
4. **Prefer public, non-personal data.** Avoid collecting individual contact details beyond what is clearly published for organizational contact.

For more on safe crawling, see [RESPONSIBLE_USE.md](RESPONSIBLE_USE.md).
