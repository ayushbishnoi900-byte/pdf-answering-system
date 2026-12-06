# pdf-answering-system

A Python-based application that allows users to upload PDF documents and receive AI-generated answers to questions about their content.

## Description

pdf-answering-system uses prompt engineering and language models to extract information from PDF documents and provide relevant, context-aware responses.

## Features

- Upload PDF documents
- Ask questions about PDF content
- Generate contextual AI responses
- Process text from PDF files
- Simple and professional user interface

## Technologies Used

- Python
- Gemini API
- PDF text extraction libraries
- HTML, CSS, and JavaScript
- Prompt engineering

## Installation

1. Clone the repository:

```bash
git clone https://github.com/ayushbishnoi900-byte/pdf-answering-system.git
cd pdf-answering-system
```

2. Create a virtual environment:

```bash
python -m venv venv
source venv/bin/activate
```

On Windows:

```bash
venv\Scripts\activate
```

3. Install the dependencies:

```bash
pip install -r requirements.txt
```

4. Configure your API key in a `.env` file:

```env
GEMINI_API_KEY=your_api_key_here
```

## Usage

Run the application:

```bash
python app.py
```

Open the application in your browser and:

1. Upload a PDF document.
2. Enter a question about the document.
3. Submit the question to receive an AI-generated answer.

## Testing

Run the test suite with:

```bash
python -m unittest
```

For pytest:

```bash
pytest
```

## Author

**ayushbishnoi900-byte**
