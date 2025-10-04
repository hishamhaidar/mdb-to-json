# MDB to JSON Converter

A Node.js utility to convert Microsoft Access database (.mdb) files to JSON format with memory optimization for large databases.

## Features

- ✅ Converts all tables from MDB files to JSON
- ✅ Memory optimized streaming for large databases
- ✅ Handles various data types (Date, Buffer, etc.)
- ✅ Configurable chunk size for processing
- ✅ Command-line interface
- ✅ Progress tracking and detailed logging

## Installation

1. Clone this repository:
```bash
git clone <your-repo-url>
cd mdb-to-json
```

2. Install dependencies:
```bash
npm install
```

## Usage

### Basic Usage
```bash
npm run convert <input.mdb> [output.json]
```

### Advanced Usage
```bash
node index.js input.mdb output.json --chunk-size=1000
```

### Parameters
- `input.mdb` - Path to your MDB file (required)
- `output.json` - Output JSON file path (optional, defaults to `db_full.json`)
- `--chunk-size` - Number of records to process at once (optional, defaults to 1000)

## Examples

Convert an MDB file to JSON:
```bash
npm run convert database.mdb
# Output: db_full.json
```

Convert with custom output file:
```bash
npm run convert database.mdb my-data.json
```

Convert with custom chunk size for better memory management:
```bash
node index.js large-database.mdb output.json --chunk-size=500
```

## Output Format

The converter creates a JSON file with the following structure:
```json
{
  "TableName1": [
    {
      "column1": "value1",
      "column2": "value2"
    }
  ],
  "TableName2": [
    {
      "column1": "value1",
      "column2": "value2"
    }
  ]
}
```

## Data Type Handling

- **Dates**: Converted to ISO 8601 strings
- **Binary data**: Converted to Base64 strings
- **Other types**: Preserved as-is

## Requirements

- Node.js 14 or higher
- Windows, macOS, or Linux

## Dependencies

- `mdb-reader`: For reading Microsoft Access databases

## License

ISC

## Contributing

Feel free to submit issues and pull requests.