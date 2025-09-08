# AI Subtitle Translator

A command-line tool for translating subtitle files using AI language models. The tool supports multiple AI providers (OpenAI and Ollama) and includes features for handling large subtitle files, error recovery, and validation.

## Installation

1. Install [Bun](https://bun.sh/) if you haven't already
2. Clone this repository
3. Install dependencies:

```bash
bun install
```

## Configuration

Create a `.env` file in the project root with the following variables:

```env
# Required for OpenAI
OPENAI_API_KEY=your_openai_api_key

# Optional
LLM_API_BASE_URL=your_openai_compatible_api_base_url
```

## Usage

### Basic Usage

```bash
bun run index.ts --input path/to/input.srt --output path/to/output.srt
```

### Command Line Options

```
--input, -i     Path to the input subtitle file (required)
--output, -o    Path to save the translated subtitle file (required)
--model, -m     Primary AI model to use (default: gemini-2.0-flash)
--debug, -d     Enable debug logging
```

### Example

```bash
# Translate using default settings
bun run index.ts -i input.srt -o output.srt

# Specify a different model
bun run index.ts -i input.srt -o output.srt -m gpt-3.5-turbo

# Enable debug logging
bun run index.ts -i input.srt -o output.srt -d
```
