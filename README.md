![Switchyard groups a batch into review, digest and quarantine](overview.svg)

# Switchyard for n8n

[![Tests](https://github.com/prottete/switchyard-n8n/actions/workflows/test.yml/badge.svg)](https://github.com/prottete/switchyard-n8n/actions/workflows/test.yml)  ·  **JavaScript · Node.js 22**  ·  [Project collection](https://github.com/prottete)

An importable, manual workflow for triaging findings. Six built-in nodes take a sample batch, collapse repeated evidence and produce three output queues. There are no embedded credentials, webhooks or delivery actions.

**[Workflow JSON](switchyard.json)** · [Sample input](sample.json) · [Expected results](expected.json)

## Import and run

1. Download the repository or save the raw `switchyard.json` file.
2. In n8n, open a new workflow and choose **Import from File** in the workflow menu.
3. Choose the JSON file, inspect the Code nodes and execute the workflow manually.
4. Open each of the three final nodes and compare the output below.

| Queue | Unique entries | Input records | Policy |
| --- | ---: | ---: | --- |
| Human review | 3 | 4 | High severity, including one exact duplicate |
| Daily digest | 2 | 2 | Medium and low severity |
| Quarantine | 0 | 0 | Malformed records or conflicting IDs |

Daily digest names a queue. No schedule is configured. Running the workflow does not send messages. An n8n instance may retain execution data, so use synthetic records for the demo.

## Test without n8n

With Node.js 22+, no npm install is required.

```sh
node replay.js sample.json
node --test
```

The tests compare the checked-in export against the builder and exercise generated Code node bodies with a simulated `$input.first()` interface. They do not launch an n8n runtime.

## Adapt the pipeline

Replace **Load findings** with one node that returns a single item whose JSON contains `batch`, an array. Each finding has exactly four string fields.

```json
{"batch":[{"id":"cpu-8","source":"kernelscope","severity":"high","summary":"CPU peaked at 98%."}]}
```

Allowed sources are [KernelScope](https://github.com/prottete/kernelscope) and [Eventloom](https://github.com/prottete/eventloom). IDs are scoped to a source. If two rows share a key but disagree on severity or summary, the entire group moves to quarantine. Invalid rows expose only their row index and a reason. An empty batch still yields three empty summaries.

Edit `pipeline.js` for policy changes or `sample.json` for fixtures. Run `node build.js` to regenerate the export and `node --test` to check it. The builder embeds the sample verbatim. Never use a private export as the checked-in fixture.

## Design references

The [n8n repository](https://github.com/n8n-io/n8n), [Code node documentation](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.code/) and [workflow import guide](https://docs.n8n.io/workflows/export-import/) informed the node layout and JSON format.
