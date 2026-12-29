#!/bin/sh
# Render the browser artwork. Launchers apply their own mask to a square,
# so fill the corners of those exports with the color of the outline.
set -eu
cd "$(dirname "$0")/../public/brand"
gdk-pixbuf-thumbnailer -s 192 mark.svg icon-192.png
gdk-pixbuf-thumbnailer -s 512 mark.svg icon-512.png
for size in 180 512
do
  sed -E 's#^  (<rect .*stroke="([^"]+)".*)#  <rect width="64" height="64" fill="\2"/>\n  \1#' mark.svg |
    gdk-pixbuf-thumbnailer -s "$size" /dev/stdin "square-$size.png"
done
