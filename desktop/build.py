"""Build the offline x64 WinForms app. Python 3.10+, Windows .NET Framework compiler."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SDK = "microsoft.web.webview2"
VERSION = "1.0.2903.40"
SHA256 = "ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74"
URL = f"https://api.nuget.org/v3-flatcontainer/{SDK}/{VERSION}/{SDK}.{VERSION}.nupkg"
COMPILER = Path(os.environ["WINDIR"]) / "Microsoft.NET/Framework64/v4.0.30319/csc.exe"

def icon(path):
    # Source geometry for the same stacked layers used in the sidebar.
    ico = Image.new("RGBA", (512, 512))
    pen = ImageDraw.Draw(ico)
    pen.rounded_rectangle((0, 0, 511, 511), 112, fill="#101c32")
    for y, color in [(332, "#578dfd"), (254, "#5ac4ee"), (176, "#71edcc")]:
        pen.polygon([(256, y-99), (440,y), (256,y+99), (72,y)], fill=color)
    pen.polygon([(256,137), (329,176), (256,215), (183,176)], fill="#101c32")
    ico.save(path, sizes=[(i,i) for i in [16,24,32,48,64,128,256]])

def build(work):
    sdk = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else work / "sdk.nupkg"
    if len(sys.argv) == 1:
        sdk.write_bytes(urlopen(URL, timeout=60).read())
    if hashlib.sha256(sdk.read_bytes()).hexdigest() != SHA256:
        raise ValueError("WebView2 package does not match the pinned SHA-256")
    refs = []
    with ZipFile(work/"package.zip", "w", ZIP_DEFLATED) as bundle, ZipFile(sdk) as archive:
        for name in ["lib/net462/Microsoft.Web.WebView2.Core.dll",
                     "lib/net462/Microsoft.Web.WebView2.WinForms.dll",
                     "runtimes/win-x64/native/WebView2Loader.dll", "LICENSE.txt","NOTICE.txt"]:
            dest = work / Path(name).name
            dest.write_bytes(archive.read(name))
            if name.startswith("lib/"):
                refs.append("/reference:"+str(dest))
            bundle.write(dest, "site/webview2/"+dest.name if name.endswith(".txt") else dest.name)
        for src in sorted(ROOT.rglob("*")):
            rel = src.relative_to(ROOT)
            if not src.is_file() or (len(rel.parts)>1 and rel.parts[0] not in ("audit","abaqus_link","templates")):
                continue
            if src.suffix in (".js",".css",".html",".md",".csv",".json",".inp",".template",".py"):
                bundle.write(src, "site/"+rel.as_posix())
    icon(work/"logo.ico")
    subprocess.run([str(COMPILER),"/nologo","/target:winexe","/platform:x64","/optimize+",
                    "/win32manifest:"+str(ROOT/"desktop/app.manifest"),"/win32icon:logo.ico",
                    "/resource:package.zip,package","/reference:System.IO.Compression.dll",
                    "/reference:System.IO.Compression.FileSystem.dll",*refs,
                    "/out:RubberCalib.exe",str(ROOT/"desktop/Program.cs")],cwd=work,check=True)
    output = ROOT / "RubberCalib.exe"
    output.write_bytes((work/"RubberCalib.exe").read_bytes())
    print(output, output.stat().st_size, "bytes")

if __name__=="__main__":
    with TemporaryDirectory(prefix="rubbercalib-build-") as folder:
        build(Path(folder))
