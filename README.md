# Dotforge

A label maker that runs in the browser, at [dotforge.tailstory.dev](https://dotforge.tailstory.dev/).

Set the label's size in millimetres, place text and barcodes on it, and download the result as a `.dotforge` file to open again later. To make many labels at once, open a CSV or Excel file and put its columns on the label as fields, such as `{{Size}}`. The label then shows each row in turn, and printing gives one label per row, or as many as a column says.

Labels and spreadsheets stay on your computer: the editor sends nothing to a server.

The file format is defined by [`@dotforge/core`](https://github.com/tailstory/dotforge-core).

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) covers setup, tests and deploys. [AGENTS.md](AGENTS.md) covers the checks, the rules and where things live.

## License

Copyright 2025 Tailstory. [Apache 2.0](LICENSE).
