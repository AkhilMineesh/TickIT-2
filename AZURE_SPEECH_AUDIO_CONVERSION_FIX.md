# Azure Speech Audio Format Conversion Fix

## Problem

Azure Speech REST API requires **WAV/PCM format (16kHz, 16-bit, mono)**, but browsers record audio in **WebM** format. Azure accepts WebM requests but cannot properly decode/recognize speech from WebM, resulting in empty recognition results.

## Solution Options

### Option 1: Use Azure Speech SDK WebSocket API (Recommended)

The Azure Speech SDK WebSocket API supports more audio formats including WebM, and handles format conversion automatically.

**Pros:**

- Better format support
- Automatic format handling
- Real-time recognition
- More reliable

**Cons:**

- Requires installing Azure Speech SDK
- More complex implementation

### Option 2: Audio Format Conversion on Server

Convert WebM to WAV on the server before sending to Azure Speech.

**Pros:**

- Can keep using REST API
- Server-side processing

**Cons:**

- Requires additional library (ffmpeg or similar)
- More server processing

### Option 3: Use Browser-Based Audio Conversion

Convert audio in the browser before sending to server.

**Pros:**

- Client-side processing
- No server overhead

**Cons:**

- Requires client-side library
- May impact performance

## Recommended: Install and Use Azure Speech SDK

The easiest and most reliable solution is to use Azure Speech SDK's WebSocket API which handles format conversion automatically.

### Steps:

1. Install Azure Speech SDK: `npm install @microsoft/cognitiveservices-speech-sdk`
2. Use WebSocket-based recognition instead of REST API
3. The SDK handles WebM → WAV conversion automatically

This is the most reliable solution and is what Microsoft recommends for browser-based speech recognition.

