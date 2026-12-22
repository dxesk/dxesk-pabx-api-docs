# Audio Requirements

Every prompt you [upload](/api/content-upload) has to be in this format. It is the one telephone
lines use.

| Property | Requirement |
| --- | --- |
| File | WAV, with a name that ends in `.wav` |
| Encoding | A-law or mu-law. Plain PCM is refused. |
| Bit depth | 8-bit |
| Sample rate | 8000 Hz (8 kHz) |
| Channels | Mono (single channel) |
| Size | Up to 5 MB, about 10 minutes |

Anything else gets `400 VALIDATION_FAILED`, and `fields.file` says what is wrong.

## Converting

`ffmpeg` does it all in one go:

```bash
ffmpeg -i input.mp3 -ar 8000 -ac 1 -acodec pcm_mulaw output.wav
```

| Flag | Sets |
| --- | --- |
| `-ar 8000` | 8 kHz sample rate |
| `-ac 1` | Mono |
| `-acodec pcm_mulaw` | 8-bit mu-law. Use `pcm_alaw` for A-law. |

With `sox`:

```bash
sox input.wav -r 8000 -c 1 -b 8 -e mu-law output.wav
```

## Verifying before upload

Check a file locally rather than finding out from a rejected API call:

```bash
ffprobe -v error -show_entries stream=codec_name,sample_rate,channels \
  -of default=noprint_wrappers=1 output.wav
```

Expected:

```
codec_name=pcm_mulaw
sample_rate=8000
channels=1
```

A WAV header check in TypeScript needs no dependencies, since the fields sit at fixed
offsets:

```ts
import { readFile } from "node:fs/promises";

export async function isValidPrompt(path: string): Promise<boolean> {
  const buf = await readFile(path);

  if (buf.length < 44) return false;
  if (buf.toString("ascii", 0, 4) !== "RIFF") return false;
  if (buf.toString("ascii", 8, 12) !== "WAVE") return false;

  const encoding = buf.readUInt16LE(20);
  const channels = buf.readUInt16LE(22);
  const sampleRate = buf.readUInt32LE(24);
  const bitsPerSample = buf.readUInt16LE(34);

  const lawEncoded = encoding === 6 || encoding === 7;
  return lawEncoded && channels === 1 && sampleRate === 8000 && bitsPerSample === 8;
}
```

`6` is A-law and `7` is mu-law. This reads the usual header, which is what the commands above write.
A file with extra chunks before `fmt ` needs a real parser.

::: tip 8-bit at 8 kHz sounds thin, and that is expected
These are telephony constraints, not quality settings. Record or synthesise at a higher
rate and downsample as the final step. Converting up from an already degraded file only
compounds the artefacts.
:::

## Reuse over re-upload

A prompt isn't tied to a phone number. Upload it once with [Content Upload](/api/content-upload), keep
the `contentId`, and use it in every [outbound call](/api/outbound-call) of the same service.
