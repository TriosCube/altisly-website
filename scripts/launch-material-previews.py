"""Regenerate PDF sidecars locally when the source materials change."""
import json
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.sax.saxutils import escape
from zipfile import ZipFile

from PIL import Image
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph


def image_page(pdf, image):
    with Image.open(image) as source:
        width, height = source.size
        scale = 842 / max(width, height)
        page = (width * scale, height * scale)
        pdf.setPageSize(page)
        pdf.drawImage(ImageReader(source), 0, 0, *page, mask="auto")
        pdf.showPage()


def contents(pdf, archive):
    with ZipFile(archive) as kit:
        names = [item.filename for item in kit.infolist() if not item.is_dir()]
    styles = getSampleStyleSheet()
    width, height = A4
    pdf.setPageSize(A4)
    y = 0
    for name in names:
        line = Paragraph(escape(name), styles["BodyText"])
        _, line_height = line.wrap(width - 88, height)
        if y - line_height < 44:
            if y:
                pdf.showPage()
            pdf.setFont("Helvetica-Bold", 16)
            pdf.drawString(44, height - 54, "Kit contents")
            y = height - 78
        y -= line_height
        line.drawOn(pdf, 44, y)
        y -= 5
    pdf.showPage()


def build(directory):
    materials = json.loads((directory / "manifest.json").read_text())
    previews = directory / "previews"
    previews.mkdir(exist_ok=True)
    documents = [directory / item["file"] for item in materials if item["file"].endswith(".docx")
                 and not item["file"].endswith("-protected.docx")]
    if documents:
        with TemporaryDirectory() as tmp:
            subprocess.run(["soffice", "-env:UserInstallation=" + (Path(tmp) / "profile").as_uri(),
                            "--headless", "--convert-to", "pdf:writer_pdf_Export", "--outdir", tmp,
                            *documents], check=True, timeout=240)
            for doc in documents:
                shutil.move(Path(tmp) / doc.with_suffix(".pdf").name, previews / (doc.name + ".pdf"))

    for item in materials:
        source = directory / item["file"]
        target = previews / (source.name + ".pdf")
        if source.name.endswith("-protected.docx"):
            continue
        if source.suffix == ".pdf":
            continue  # Already a finished PDF, sometimes with a password.
        elif source.suffix != ".docx":
            pdf = Canvas(str(target), pagesize=A4)
            pdf.setTitle(item["title"])
            if source.suffix == ".zip":
                cover = next((other for other in materials if other["group"] == item["group"]
                              and other["title"].lower().endswith(" preview")
                              and other["title"].lower()[:-8] in item["title"].lower()), None)
                if cover:
                    image_page(pdf, directory / cover["file"])
                contents(pdf, source)
            elif source.suffix in {".png", ".jpeg", ".jpg"}:
                image_page(pdf, source)
            else:
                raise ValueError(f"Unsupported preview format: {source.suffix}")
            pdf.save()
        subprocess.run(["pdfinfo", str(target)], check=True, stdout=subprocess.DEVNULL)


if __name__ == "__main__":
    build(Path(sys.argv[1]).resolve())
