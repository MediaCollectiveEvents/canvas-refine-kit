"""Generate fictional Phase 1 media files in a new local directory (requires FFmpeg)."""
import math
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
import wave
from zipfile import ZIP_DEFLATED, ZipFile
import zlib


def png(path, colours):
    def chunk(kind, payload):
        data = kind + payload
        return struct.pack(">I", len(payload)) + data + struct.pack(">I", zlib.crc32(data))

    width, height = 480, 270
    rows = b"".join(
        b"\x00" + bytes(colours[y // 90]) * width for y in range(height)
    )
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(rows))
        + chunk(b"IEND", b"")
    )


def transcript(path):
    with ZipFile(path, "w", ZIP_DEFLATED) as document:
        document.writestr("[Content_Types].xml", '''<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>''')
        document.writestr("_rels/.rels", '''<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>''')
        document.writestr("word/document.xml", '''<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>OFF AIR Rehearsal fixture. This synthetic transcript accompanies a test tone.</w:t></w:r></w:p></w:body></w:document>''')


def run(destination):
    destination.mkdir()
    marketing = destination / "sponsor-reports-private/off-air/marketing"
    gallery = destination / "event-gallery-private/off-air/gallery"
    panels = destination / "offair-panel-recordings"
    for path in (marketing, gallery, panels):
        path.mkdir(parents=True)
    colours = ((26, 47, 67), (79, 162, 154), (225, 216, 146))
    for name in ("off-air-logo", "off-air-email-signature", "off-air-social-media"):
        png(marketing / f"{name}.png", colours)
    png(gallery / "4c000000-0000-4000-8000-000000000005.png", colours[::-1])
    png(gallery / "4c000000-0000-4000-8000-000000000006.png", colours)
    transcript(panels / "the-debrief.docx")
    with TemporaryDirectory() as temporary:
        tone = Path(temporary) / "tone.wav"
        with wave.open(str(tone), "wb") as stream:
            stream.setparams((1, 2, 44100, 0, "NONE", "not compressed"))
            samples = [int(1800 * math.sin(i * 2 * math.pi * 440 / 44100)) for i in range(44100)]
            stream.writeframes(struct.pack("<44100h", *samples))
        subprocess.run(["ffmpeg", "-v", "error", "-i", str(tone), "-c:a", "aac",
                        str(panels / "the-debrief.m4a")], check=True)


if __name__ == "__main__":
    run(Path(sys.argv[1]))
